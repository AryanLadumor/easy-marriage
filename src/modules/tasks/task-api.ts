import { getCurrentWedding, WeddingError } from "@/modules/weddings/wedding-service";
import { readWeddingPayload, requireWeddingOrigin, weddingErrorResponse } from "@/modules/weddings/wedding-api";
import { deleteTask, getTask, listTasks, saveTask, taskStore } from "./task-service";

export async function taskRequest(request: Request, taskId?: string) {
  const headers = new Headers({ "Cache-Control": "private, no-store" });
  const { method } = request;
  try {
    if (method !== "GET" && method !== "HEAD") requireWeddingOrigin(request, "Open EasyMarriage before changing tasks.");
    const workspace = await getCurrentWedding(request.headers, headers);
    if (!workspace) throw new WeddingError(403, "FORBIDDEN", "Active wedding membership required.");
    const { id, timezone } = workspace.wedding;
    const expected = request.headers.get("X-Expected-Wedding");
    if (expected !== null && expected !== id + "/" + timezone) {
      throw new WeddingError(409, "WORKSPACE_CHANGED", "Your wedding or time zone changed. Refresh the page.");
    }
    const store = await taskStore(id);
    const version = request.headers.get("If-Match");
    if (taskId && method === "DELETE") return Response.json(await deleteTask(store, taskId, version), { headers });
    if (method === "POST" || method === "PATCH") {
      const data = await saveTask(store, await readWeddingPayload(request, 16384), taskId, version);
      return Response.json({ data }, { headers, status: method === "POST" ? 201 : 200 });
    }
    if (taskId) return Response.json({ data: await getTask(store, taskId) }, { headers });
    const result = await listTasks(store, new URL(request.url).searchParams, workspace.membershipId);
    return Response.json(result, { headers });
  } catch (error) {
    return weddingErrorResponse(method + " tasks", error, headers);
  }
}
