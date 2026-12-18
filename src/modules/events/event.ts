export const eventTypes = {
  ROKA: "Roka", ENGAGEMENT: "Engagement", MEHENDI: "Mehendi",
  HALDI: "Haldi", SANGEET: "Sangeet", COCKTAIL: "Cocktail",
  WEDDING: "Wedding", RECEPTION: "Reception", CUSTOM: "Custom",
};

export type EventType = keyof typeof eventTypes;
export const textLimits = { name: 120, venueName: 160, address: 500, dressCode: 160, description: 2000 };
export type EventFields = {
  name: string;
  type?: EventType | null;
  startsAt: string;
  endsAt?: string | null;
  venueName?: string;
  address?: string;
  dressCode?: string;
  description?: string;
};

export type WeddingEvent = EventFields & { id: string; updatedAt: string; archivedAt?: string };
export type EventSummary = { count: number; upcoming: WeddingEvent[] };

export function localParts(instant: string, timeZone: string) {
  const date = new Date(instant);
  return {
    day: date.toLocaleDateString("sv-SE", { timeZone }),
    time: date.toLocaleTimeString("en-GB", { timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }),
  };
}

// Try both sides of a clock change. A skipped wall time has no match.
// For repeated times prefer the original instant on edits, otherwise the earlier one.
export function toInstant(day: string, time: string, zone: string, original?: string | null) {
  const wall = Date.parse(day + "T" + time + ":00Z");
  if (!Number.isFinite(wall)) return null;
  const matches = (iso: string) => {
    const parts = localParts(iso, zone);
    return parts.day === day && parts.time === time;
  };
  if (original && matches(original)) return original;
  for (const hours of [-24, 0, 24]) {
    const probe = wall + hours * 3600000;
    const parts = localParts(new Date(probe).toISOString(), zone);
    const offset = Date.parse(parts.day + "T" + parts.time + ":00Z") - probe;
    if (!Number.isFinite(offset)) continue;
    const candidate = new Date(wall - offset).toISOString();
    if (matches(candidate)) return candidate;
  }
  return null;
}

export function displayDate(iso: string, timeZone: string) {
  return new Date(iso).toLocaleDateString("en-GB", { dateStyle: "full", timeZone });
}

export function eventHours(event: Pick<EventFields, "startsAt" | "endsAt">, timeZone: string) {
  const time = (value: string) => new Date(value).toLocaleTimeString("en-US", {
    timeZone, hour: "numeric", minute: "2-digit",
  });
  const start = time(event.startsAt);
  if (!event.endsAt) return start;
  const sameDay = localParts(event.startsAt, timeZone).day === localParts(event.endsAt, timeZone).day;
  const endDate = sameDay ? "" : new Date(event.endsAt).toLocaleDateString("en-GB", {
    timeZone, day: "numeric", month: "short", year: "numeric",
  }) + ", ";
  return start + " – " + endDate + time(event.endsAt);
}
