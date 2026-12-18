import "server-only";

import { createHash, randomUUID } from "node:crypto";
import { mkdir, rename, unlink, writeFile } from "node:fs/promises";
import { join } from "node:path";

export function resendConfigured() {
  return Boolean(process.env.RESEND_API_KEY?.trim() && process.env.RESEND_FROM_EMAIL?.trim());
}

export function usesResendTestSender() {
  return /@resend\.dev>?$/i.test(process.env.RESEND_FROM_EMAIL?.trim() ?? "");
}

export function getEmailDelivery(development: boolean, loopback: boolean) {
  const allowedEmail = development ? process.env.RESEND_DEV_ALLOWED_EMAIL?.trim().toLowerCase() || undefined : undefined;
  const testSender = usesResendTestSender();
  const resend = resendConfigured() && (!development || (
    process.env.RESEND_DEV_DELIVERY === "true" && (!testSender || Boolean(allowedEmail))
  ));
  return { outbox: development && loopback && process.env.AUTH_DEV_OUTBOX === "true", resend, allowedEmail, testSender };
}

type TransactionalEmail = {
  kind: "verification" | "invitations" | "guest-invitations" | "rsvp-reminders";
  to: string;
  subject: string;
  text: string;
  html?: string;
  idempotencyKey?: string;
};

async function writeOutboxMessage(input: TransactionalEmail, recipient: string) {
  const folder = join(process.cwd(), ".auth-mail", input.kind);
  const readable = recipient.replace(/[^a-z0-9@._-]/g, "_").slice(0, 60);
  const hash = createHash("sha256").update(recipient).digest("hex").slice(0, 12);
  const file = join(folder, `latest-${readable}-${hash}.txt`);
  const temporary = join(folder, `.${randomUUID()}.tmp`);
  await mkdir(folder, { recursive: true, mode: 0o700 });
  try {
    await writeFile(temporary, `Saved: ${new Date().toISOString()}\nTo: ${input.to}\nSubject: ${input.subject}\n\n${input.text}\n`, { flag: "wx", mode: 0o600 });
    await rename(temporary, file);
  } catch (error) {
    await unlink(temporary).catch(() => {});
    throw error;
  }
}

export class EmailDeliveryError extends Error {
  constructor(public retryable: boolean, public uncertain: boolean = false) {
    super("Email delivery failed");
  }
}

export async function sendTransactionalEmail(input: TransactionalEmail, delivery: ReturnType<typeof getEmailDelivery>) {
  const recipient = input.to.trim().toLowerCase();
  if (delivery.outbox) await writeOutboxMessage(input, recipient);
  if (!delivery.resend || (delivery.allowedEmail && recipient !== delivery.allowedEmail)) {
    if (delivery.outbox) return null;
    throw new EmailDeliveryError(false);
  }
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY?.trim()}`,
      "Content-Type": "application/json",
      ...(input.idempotencyKey ? { "Idempotency-Key": input.idempotencyKey } : {}),
    },
    body: JSON.stringify({
      from: process.env.RESEND_FROM_EMAIL?.trim(),
      to: [input.to],
      subject: input.subject,
      text: input.text,
      ...(input.html && { html: input.html }),
    }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) {
    console.error("Resend rejected an email request.", { status: response.status, testSender: usesResendTestSender() });
    throw new EmailDeliveryError(response.status === 429 || response.status >= 500 || response.status === 409, response.status >= 500 || response.status === 409);
  }
  const result = await response.json().catch(() => null);
  return typeof result?.id === "string" ? result.id as string : null;
}
