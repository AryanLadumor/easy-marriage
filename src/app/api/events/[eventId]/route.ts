import { eventRoute } from "@/modules/events/event-api";
import { changeEvent, getEvent } from "@/modules/events/event-service";
import { readWeddingPayload } from "@/modules/weddings/wedding-api";

type Context = RouteContext<"/api/events/[eventId]">;

export const GET = eventRoute<Context>(async (id, _, { params }) => getEvent(id, (await params).eventId));

export const PATCH = eventRoute<Context>(async (id, request, { params }) =>
  changeEvent(id, (await params).eventId, request.headers.get("If-Match"),
    { archive: false, payload: await readWeddingPayload(request, 16384) }));

export const DELETE = eventRoute<Context>(async (id, request, { params }) =>
  changeEvent(id, (await params).eventId, request.headers.get("If-Match"), { archive: true }));
