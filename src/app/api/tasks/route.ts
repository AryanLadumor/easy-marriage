import { taskRequest } from "@/modules/tasks/task-api";

export function GET(request: Request) {
  return taskRequest(request);
}

export const POST = GET;
