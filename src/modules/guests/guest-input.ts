import { ObjectId } from "mongodb";
import { WeddingError } from "@/modules/weddings/wedding-service";
import { isGuestEmailValid, rsvpLabels, type GuestFields, type RsvpStatus } from "./guest";

const editable = ["name", "email", "phone", "maxGuests", "invitedEventIds", "notes"];
const phonePattern = /^(?=.*\d)[\d+().\s-]+$/u;

function invalid(message: string): never {
  throw new WeddingError(400, "VALIDATION_ERROR", message);
}

export function guestInput(value: unknown, previous?: GuestFields): GuestFields {
  if (!value || typeof value !== "object" || Array.isArray(value) ||
    !Object.keys(value).length || Object.keys(value).some(key => !editable.includes(key))) {
    invalid("Send only editable guest fields.");
  }
  const fields: Record<string, unknown> = {
    email: "", phone: "", maxGuests: 1, invitedEventIds: [], notes: "", ...previous, ...value,
  };
  function field(key: string, max: number) {
    const raw = fields[key];
    if (typeof raw !== "string" || raw.trim().length > max) invalid("Check the guest details and field lengths.");
    return raw.trim();
  }
  const name = field("name", 120);
  if (!name) invalid("Enter a guest name.");
  const email = field("email", 254);
  const phone = field("phone", 40);
  if (!isGuestEmailValid(email)) invalid("Enter a valid email address.");
  if (phone && !phonePattern.test(phone)) invalid("Enter a valid phone number.");
  const { maxGuests, invitedEventIds } = fields;
  if (typeof maxGuests !== "number" || !Number.isInteger(maxGuests) || maxGuests < 1 || maxGuests > 10000) {
    invalid("Party size must be a whole number from 1 to 10,000.");
  }
  if (!Array.isArray(invitedEventIds) || invitedEventIds.length > 100 ||
    invitedEventIds.some(id => typeof id !== "string" || !ObjectId.isValid(id))) invalid("Choose up to 100 valid events.");
  const normalized = invitedEventIds.map(id => id.toLowerCase());
  if (new Set(normalized).size !== normalized.length) invalid("Select each event only once.");
  return { name, email, phone, maxGuests, invitedEventIds: normalized, notes: field("notes", 2000) };
}

export function guestQuery(query: URLSearchParams) {
  const allowed = ["page", "limit", "search", "rsvpStatus", "eventId", "invitationSent"];
  for (const key of query.keys()) {
    if (!allowed.includes(key) || query.getAll(key).length !== 1) invalid("Invalid guest filter.");
  }
  function number(key: string, fallback: number, max: number) {
    const raw = query.get(key);
    if (raw === null) return fallback;
    if (!/^[1-9]\d*$/.test(raw) || Number(raw) > max) invalid("Invalid page or page size.");
    return Number(raw);
  }
  const search = (query.get("search") ?? "").trim();
  const rsvp = query.get("rsvpStatus");
  const eventId = query.get("eventId");
  const sent = query.get("invitationSent");
  if (search.length > 120 || (rsvp !== null && !Object.hasOwn(rsvpLabels, rsvp)) ||
    (eventId !== null && !ObjectId.isValid(eventId)) || (sent !== null && sent !== "true" && sent !== "false")) {
    invalid("Invalid guest filter.");
  }
  return {
    page: number("page", 1, 100000), limit: number("limit", 20, 100), search,
    rsvp: rsvp as RsvpStatus | null, eventId: eventId === null ? null : new ObjectId(eventId), sent,
  };
}
