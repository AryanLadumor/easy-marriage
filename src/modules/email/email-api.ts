import "server-only";
import { timingSafeEqual } from "node:crypto";
import { after } from "next/server";
import { ObjectId } from "mongodb";
import { getCurrentWedding, WeddingError } from "@/modules/weddings/wedding-service";
import { readWeddingPayload, requireWeddingOrigin, weddingErrorResponse, weddingResponse } from "@/modules/weddings/wedding-api";
import { batchId, batchSummary, previewEmails, processEmails, queueEmails, readSelection, retryBatch } from "./email-service";
import type { EmailKind } from "./email";

function schedule(weddingId: string, batch: string) {
  after(async () => {
    try { await processEmails({ weddingId: new ObjectId(weddingId), batchId: batch }); }
    catch { console.error("Unable to process scheduled guest emails."); }
  });
}

export async function emailRequest(request: Request, action: "preview" | "single" | "bulk" | "batch" | "retry", type?: EmailKind, id?: string) {
  const headers = new Headers({ "Cache-Control": "private, no-store" });
  try {
    if (request.method === "POST") requireWeddingOrigin(request, "Open your wedding workspace before sending email.");
    const workspace = await getCurrentWedding(request.headers, headers);
    if (!workspace) throw new WeddingError(403, "FORBIDDEN", "Active wedding membership required.");
    const wedding = workspace.wedding;
    const expected = request.headers.get("X-Expected-Wedding");
    if (expected !== null && expected !== wedding.id + "/" + wedding.timezone) throw new WeddingError(409, "WORKSPACE_CHANGED", "Your wedding changed. Refresh the page.");
    if (action === "batch") {
      const result = await batchSummary(wedding.id, batchId(id));
      return weddingResponse({ ...result.summary, rows: result.rows }, headers);
    }
    if (action === "retry") {
      const payload = request.body ? await readWeddingPayload(request) : {};
      if (!payload || typeof payload !== "object" || Array.isArray(payload)) throw new WeddingError(400, "VALIDATION_ERROR", "Invalid retry selection.");
      const job = (payload as { jobId?: unknown }).jobId;
      if (job !== undefined && (typeof job !== "string" || !ObjectId.isValid(job))) throw new WeddingError(400, "VALIDATION_ERROR", "Invalid email job.");
      const batch = batchId(id);
      const result = await retryBatch(wedding.id, batch, typeof job === "string" ? job.toLowerCase() : undefined);
      if (result.retried) schedule(wedding.id, batch);
      return weddingResponse(result, headers);
    }
    const payload = action === "single" ? { scope: "SELECTED", guestIds: [id] } : await readWeddingPayload(request, 40 * 1024);
    if (action === "preview") type = (payload as { type?: EmailKind })?.type;
    if (type !== "GUEST_INVITATION" && type !== "RSVP_REMINDER") throw new WeddingError(400, "VALIDATION_ERROR", "Invalid email type.");
    const scope = readSelection(payload, type);
    if (action === "preview") return weddingResponse(await previewEmails(wedding.id, type, scope), headers);
    const batch = batchId(request.headers.get("X-Email-Request-Id"));
    const result = await queueEmails(wedding.id, type, scope, batch);
    if (!result.jobsCreated) throw new WeddingError(409, "NO_ELIGIBLE_RECIPIENTS", "No eligible guests. Check email addresses, RSVP status and pending sends.");
    if (action === "bulk") {
      schedule(wedding.id, batch);
      return weddingResponse(result, headers, 202);
    }
    await processEmails({ weddingId: new ObjectId(wedding.id), batchId: batch }, 1);
    const { summary } = await batchSummary(wedding.id, batch);
    if (summary.sent === 1) return Response.json({ success: true }, { headers });
    return weddingResponse({ ...result, status: summary.failed ? "FAILED" : summary.cancelled ? "CANCELLED" : "PENDING" }, headers, 202);
  } catch (error) { return weddingErrorResponse("guest email", error, headers); }
}

export async function emailWorker(request: Request) {
  const headers = new Headers({ "Cache-Control": "no-store" });
  const expected = process.env.CRON_SECRET?.trim();
  const received = request.headers.get("Authorization") ?? "";
  const actual = Buffer.from(received);
  const target = Buffer.from("Bearer " + expected);
  if (!expected || actual.length !== target.length || !timingSafeEqual(actual, target)) return Response.json({ error: { code: "UNAUTHORIZED", message: "Unauthorized." } }, { status: 401, headers });
  try { return weddingResponse(await processEmails({}, 400, 270_000), headers); }
  catch (error) { return weddingErrorResponse("email worker", error, headers); }
}
