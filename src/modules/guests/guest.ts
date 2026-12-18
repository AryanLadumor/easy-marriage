import type { EventType } from "@/modules/events/event";

const domainLabel = "[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?";
const emailPattern = new RegExp(
  "^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@" + domainLabel + "(?:\\." + domainLabel + ")+$", "i",
);

export function isGuestEmailValid(email: string) {
  const value = email.trim();
  return !value || (value.length <= 254 && emailPattern.test(value));
}

const guestCount = new Intl.NumberFormat("en-IN");

export function formatGuestCount(count: number) {
  return guestCount.format(count);
}

export const rsvpLabels = { PENDING: "Pending", ATTENDING: "Attending", NOT_ATTENDING: "Not attending" };
export type RsvpStatus = keyof typeof rsvpLabels;
export type GuestEvent = { id: string; name: string; startsAt: string; endsAt?: string | null; archivedAt: string | null; type?: EventType | null; venueName?: string };
export type GuestFields = { name: string; email: string; phone: string; maxGuests: number; invitedEventIds: string[]; notes: string };
export type Guest = GuestFields & {
  id: string; invitedEvents: GuestEvent[]; rsvpStatus: RsvpStatus; attendingCount: number | null;
  invitationSentAt: string | null; lastReminderSentAt: string | null; reminderCount?: number; updatedAt: string;
};
export type GuestSummary = { groups: number; capacity: number; invitationsSent: number };
export type GuestList = { data: Guest[]; pagination: { page: number; limit: number; total: number; totalPages: number } };
