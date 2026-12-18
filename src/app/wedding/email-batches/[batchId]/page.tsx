import { after } from "next/server";
import { ObjectId } from "mongodb";
import Link from "next/link";
import { redirect } from "next/navigation";
import { loadWedding } from "@/app/wedding/load-wedding";
import { WorkspaceShell } from "@/components/wedding/dashboard/workspace-shell";
import { WeddingUnavailable } from "@/components/wedding/wedding-unavailable";
import { batchId, batchSummary, processEmails } from "@/modules/email/email-service";
import { EmailBatchProgress } from "@/components/wedding/invitations/email-batch-progress";

export const maxDuration = 60;
export const metadata = { title: "Email activity | EasyMarriage" };

export default async function Page({ params }: { params: Promise<{ batchId: string }> }) {
  const result = await loadWedding();
  if (result.message) return <WeddingUnavailable message={result.message} />;
  if (!result.workspace) redirect("/wedding/new");
  const { wedding, viewerName, membership } = result.workspace;
  const id = (await params).batchId;
  const data = await (async () => batchSummary(wedding.id, batchId(id)))().catch(() => null);
  if (data?.shouldProcess) after(async () => {
    try { await processEmails({ weddingId: new ObjectId(wedding.id), batchId: data.summary.batchId }); }
    catch { console.error("Unable to continue guest email batch."); }
  });
  return <WorkspaceShell name={viewerName} admin={membership.role === "admin"} active={data?.summary.type === "RSVP_REMINDER" ? "RSVP" : "Invitations"}>
    {data ? <EmailBatchProgress summary={data.summary} rows={data.rows} weddingHeader={wedding.id + "/" + wedding.timezone} zone={wedding.timezone} />
      : <section><h1>Email activity unavailable</h1><p>This batch could not be loaded.</p><Link href="/wedding/invitations">Return to invitations</Link></section>}
  </WorkspaceShell>;
}
