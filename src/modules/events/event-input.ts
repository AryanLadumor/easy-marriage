import { WeddingError } from "@/modules/weddings/wedding-service";
import { eventTypes, textLimits, type EventFields, type EventType } from "./event";

function invalid(message: string): never {
  throw new WeddingError(400, "VALIDATION_ERROR", message);
}

export function timestamp(value: unknown) {
  if (typeof value !== "string" ||
    !/^\d{4}-\d\d-\d\dT(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,3})?)?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/.test(value)) {
    invalid("Use an ISO date and time with a time zone offset.");
  }
  const date = new Date(value);
  const day = value.slice(0, 10);
  const calendar = new Date(day + "T00:00:00Z");
  if (!Number.isFinite(date.getTime()) || !Number.isFinite(calendar.getTime()) ||
    calendar.toISOString().slice(0, 10) !== day || date.getUTCFullYear() < 1 || date.getUTCFullYear() > 9999) {
    invalid("Choose a valid date and time.");
  }
  return date;
}

const allowed = new Set([...Object.keys(textLimits), "type", "startsAt", "endsAt"]);

export function readEvent(value: unknown, existing?: EventFields) {
  if (!value || typeof value !== "object" || Array.isArray(value) || !Object.keys(value).length ||
    Object.keys(value).some(key => !allowed.has(key))) invalid("Send only editable event fields.");
  const input: Record<string, unknown> = { ...existing, ...value };
  const text = (key: keyof typeof textLimits) => {
    const field = input[key];
    if (field === undefined) return "";
    if (typeof field !== "string" || field.trim().length > textLimits[key]) {
      invalid("Check the event text and field lengths.");
    }
    return field.trim();
  };
  const name = text("name");
  if (!name) invalid("Enter an event name.");
  const type = input.type ?? null;
  if (type !== null && (typeof type !== "string" || !Object.hasOwn(eventTypes, type))) invalid("Choose a valid event type.");
  const startsAt = timestamp(input.startsAt);
  const endsAt = input.endsAt == null ? null : timestamp(input.endsAt);
  if (endsAt && endsAt <= startsAt) invalid("End time must be after the start time.");
  return {
    name, type: type as EventType | null, startsAt, endsAt,
    venueName: text("venueName"), address: text("address"), dressCode: text("dressCode"), description: text("description"),
  };
}

export function readListQuery(url: string) {
  const query = new URL(url).searchParams;
  for (const key of query.keys()) {
    if (!["from", "to", "includeArchived"].includes(key) || query.getAll(key).length !== 1) invalid("Invalid event filter.");
  }
  const archived = query.get("includeArchived") ?? "false";
  if (!["true", "false"].includes(archived)) invalid("Invalid archive filter.");
  const from = query.has("from") ? timestamp(query.get("from")) : undefined;
  const to = query.has("to") ? timestamp(query.get("to")) : undefined;
  if (from && to && from >= to) invalid("Choose a valid date range.");
  return { includeArchived: archived === "true", from, to };
}
