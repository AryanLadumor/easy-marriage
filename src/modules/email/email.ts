export type EmailKind = "GUEST_INVITATION" | "RSVP_REMINDER";
export const emailLabels = { NOT_SENT: "Not sent", PENDING: "Queued", PROCESSING: "Processing", SENT: "Sent", FAILED: "Failed", CANCELLED: "Cancelled" };
export type EmailStatus = keyof typeof emailLabels;
export type JobStatus = Exclude<EmailStatus, "NOT_SENT">;
export type EmailScope = { scope: "SELECTED"; guestIds: string[] } | { scope: "ALL_UNSENT" | "ALL_PENDING_RSVP" };
export type EmailPreview = { total: number; eligible: number; missingEmail: number; skipped: number; alreadySent: number };
export type EmailSummary = { sent: number; awaiting: number; failed: number; missingEmail: number };
export type EmailState = { status: EmailStatus; updatedAt?: string; note?: string; batchId?: string; canRetry?: boolean };
export type EmailBatch = { batchId: string; type: EmailKind; total: number; pending: number; processing: number; sent: number; failed: number; cancelled: number; completed: boolean; retryable: number };
export type EmailBatchRow = { id: string; guestName: string; recipientEmail: string; status: JobStatus; note?: string; updatedAt: string; canRetry: boolean };
export const emailStatuses = ["PENDING", "PROCESSING", "SENT", "FAILED", "CANCELLED"] as const;

export function emailMessage(kind: EmailKind, guestName: string, bride: string, groom: string, date: string) {
  const couple = bride + " & " + groom;
  const subject = kind === "GUEST_INVITATION" ? "Wedding invitation from " + couple : "A gentle RSVP reminder from " + couple;
  const greeting = "Dear " + guestName + ",";
  const message = kind === "GUEST_INVITATION"
    ? "Together with our families, " + couple + " joyfully invite you to celebrate their wedding on " + date + "."
    : couple + " would love to know whether you can join their wedding celebrations on " + date + ". Please let us know when you can.";
  const action = kind === "GUEST_INVITATION" ? "View your invitation" : "Confirm your attendance";
  return { couple, subject, greeting, message, action };
}
