import { taskRequest } from "@/modules/tasks/task-api";

export async function GET(request: Request, context: RouteContext<"/api/tasks/[taskId]">) {
  return taskRequest(request, (await context.params).taskId);
}

export const PATCH = GET;
export const DELETE = GET;
