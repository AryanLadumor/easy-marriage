export const DEFAULT_WEDDING_TIME_ZONE = "Asia/Kolkata";
export const WEDDING_NAME_MAX_LENGTH = 100;
export const WEDDING_DESCRIPTION_MAX_LENGTH = 500;
export type MembershipRole = "admin" | "manager";

export type WeddingDetails = {
  brideName: string;
  groomName: string;
  primaryDate: string;
  timezone: string;
  title?: string;
  description?: string;
  location?: { city: string };
};

export type WeddingInput = WeddingDetails & { location: { city: string } };
export type WeddingDetailsUpdate = Partial<WeddingDetails>;
export type WeddingFieldErrors = Partial<Record<keyof WeddingDetails, string>>;

export function normalizeWeddingDescription(value: string) {
  return value.replace(/\r\n?/g, "\n");
}

export function weddingTimeZones(currentZone = DEFAULT_WEDDING_TIME_ZONE) {
  return [...new Set([
    DEFAULT_WEDDING_TIME_ZONE, "UTC", currentZone,
    ...Intl.supportedValuesOf("timeZone").filter((zone) => zone !== "Asia/Calcutta"),
  ])];
}

export function weddingTimeZoneLabel(zone: string) {
  return zone === DEFAULT_WEDDING_TIME_ZONE ? "India Standard Time (Asia/Kolkata)" : zone.replaceAll("_", " ");
}

const detailValidators = {
  brideName: (value: string) => value.length > 0 && value.length <= WEDDING_NAME_MAX_LENGTH ? undefined : "Enter the bride’s name (1–100 characters).",
  groomName: (value: string) => value.length > 0 && value.length <= WEDDING_NAME_MAX_LENGTH ? undefined : "Enter the groom’s name (1–100 characters).",
  primaryDate: (value: string) => isCalendarDate(value) ? undefined : "Choose a valid wedding date.",
  timezone: (value: string) => isTimeZone(value) ? undefined : "Choose a valid time zone.",
};
const detailFields = ["brideName", "groomName", "primaryDate", "timezone"] as const;
const weddingFields = new Set<string>([...detailFields, "title", "description", "location"]);
const editableFields = new Set<string>([...weddingFields, "expectedWeddingId"]);

function isCalendarDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith("0000")) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function isTimeZone(value: string) {
  if (!/^[A-Za-z][A-Za-z0-9_+/-]{0,99}$/.test(value)) return false;
  try {
    new Intl.DateTimeFormat("en", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

function isWeddingPayload(value: unknown, allowedFields: Set<string>): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value) &&
    Object.keys(value).every((field) => allowedFields.has(field));
}

function readWeddingDetails(data: Record<string, unknown>, fields: WeddingFieldErrors, partial = false) {
  const details: WeddingDetails = { brideName: "", groomName: "", primaryDate: "", timezone: "" };
  const changes: WeddingDetailsUpdate = {};
  for (const key of detailFields) {
    if (partial && !Object.hasOwn(data, key)) continue;
    const value = typeof data[key] === "string" ? data[key] : "";
    const normalized = key === "brideName" || key === "groomName" ? value.trim() : value;
    const message = detailValidators[key](normalized);
    if (message) fields[key] = message;
    details[key] = normalized;
    changes[key] = normalized;
  }
  return { details, changes };
}

function readLocation(value: unknown, fields: WeddingFieldErrors) {
  const city = isWeddingPayload(value, new Set(["city"])) && typeof value.city === "string" ? value.city.trim() : "";
  if (!city || city.length > WEDDING_NAME_MAX_LENGTH) {
    fields.location = "Enter the wedding city or location (1–100 characters).";
    return undefined;
  }
  return { city };
}

function readOptionalDetails(value: Record<string, unknown>, fields: WeddingFieldErrors): WeddingDetailsUpdate {
  const changes: WeddingDetailsUpdate = {};
  if (Object.hasOwn(value, "title")) {
    const title = typeof value.title === "string" ? value.title.trim() : null;
    if (title === null || title.length > WEDDING_NAME_MAX_LENGTH) {
      fields.title = "Enter a title of 100 characters or fewer.";
    } else {
      changes.title = title;
    }
  }
  if (Object.hasOwn(value, "description")) {
    const description = typeof value.description === "string" ? normalizeWeddingDescription(value.description).trim() : null;
    if (description === null || description.length > WEDDING_DESCRIPTION_MAX_LENGTH) {
      fields.description = `Enter a description of ${WEDDING_DESCRIPTION_MAX_LENGTH} characters or fewer.`;
    } else {
      changes.description = description;
    }
  }
  return changes;
}

type ValidationResult<T> = { input: T } | { message: string; fields?: WeddingFieldErrors };

export function validateWeddingInput(value: unknown): ValidationResult<WeddingInput> {
  if (!isWeddingPayload(value, weddingFields)) {
    return { message: "Send only the wedding setup fields." };
  }

  const fields: WeddingFieldErrors = {};
  const { details } = readWeddingDetails(value, fields);
  const location = readLocation(value.location, fields);
  const optionalDetails = readOptionalDetails(value, fields);
  if (!location || Object.keys(fields).length) return { message: "Check the highlighted fields.", fields };

  return { input: { ...details, ...optionalDetails, location } };
}

export function validateWeddingUpdate(value: unknown): ValidationResult<{
  expectedWeddingId: string;
  changes: WeddingDetailsUpdate;
}> {
  if (!isWeddingPayload(value, editableFields)) {
    return { message: "Send only the wedding reference and editable wedding fields." };
  }
  const { expectedWeddingId } = value;
  if (typeof expectedWeddingId !== "string" || !/^[a-f\d]{24}$/i.test(expectedWeddingId)) {
    return { message: "Reopen Edit details to get the current wedding before saving." };
  }
  if (Object.keys(value).length === 1) {
    return { message: "Send at least one editable wedding field." };
  }

  const fields: WeddingFieldErrors = {};
  const { changes } = readWeddingDetails(value, fields, true);
  const optionalDetails = readOptionalDetails(value, fields);
  const location = Object.hasOwn(value, "location") ? readLocation(value.location, fields) : undefined;
  if (Object.keys(fields).length) return { message: "Check the highlighted fields.", fields };
  return { input: { expectedWeddingId: expectedWeddingId.toLowerCase(), changes: {
    ...changes, ...optionalDetails, ...(location ? { location } : {}),
  } } };
}
