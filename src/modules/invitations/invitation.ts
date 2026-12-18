import type { EventFields } from "@/modules/events/event";
import type { RsvpStatus } from "@/modules/guests/guest";

export type PublicInvitation = {
  guest: { name: string; maxGuests: number; rsvpStatus: RsvpStatus; attendingCount: number | null };
  wedding: { brideName: string; groomName: string; weddingDate: string; timeZone: string; title?: string; location?: string };
  events: EventFields[];
};
export type RsvpAnswer = { status: Exclude<RsvpStatus, "PENDING">; attendingCount: number };
export type RsvpSummary = {
  totalGuests: number; pendingInvitations: number; attendingInvitations: number;
  notAttendingInvitations: number; totalPeopleAttending: number;
};
export const rsvpColors = { ATTENDING: "#83b88d", PENDING: "#dfc18a", NOT_ATTENDING: "#e8a0b1" };
export function responded(summary: RsvpSummary) {
  return summary.attendingInvitations + summary.notAttendingInvitations;
}
export function responsePercent(summary: RsvpSummary) {
  return summary.totalGuests ? Math.round(responded(summary) * 100 / summary.totalGuests) : 0;
}
