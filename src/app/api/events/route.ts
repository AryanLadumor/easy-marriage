import { eventRoute } from "@/modules/events/event-api";
import { readListQuery } from "@/modules/events/event-input";
import { createEvent, listEvents } from "@/modules/events/event-service";
import { readWeddingPayload } from "@/modules/weddings/wedding-api";

export const GET = eventRoute<RouteContext<"/api/events">>((id, request) => listEvents(id, readListQuery(request.url)));
export const POST = eventRoute<RouteContext<"/api/events">>(async (id, request) =>
  createEvent(id, await readWeddingPayload(request, 16384)));
