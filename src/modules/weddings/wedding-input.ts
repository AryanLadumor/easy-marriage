export const DEFAULT_WEDDING_TIME_ZONE = "Asia/Kolkata";
export const WEDDING_NAME_MAX_LENGTH = 100;
export type AdminRole = "bride" | "groom";

export type WeddingInput = {
  brideName: string;
  groomName: string;
  primaryDate: string;
  timezone: string;
  ownRole: AdminRole;
};

export type WeddingFieldErrors = Partial<Record<keyof WeddingInput, string>>;

const weddingFields = new Set(["brideName", "groomName", "primaryDate", "timezone", "ownRole"]);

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

export function validateWeddingInput(value: unknown):
  | { input: WeddingInput }
  | { message: string; fields?: WeddingFieldErrors } {
  if (!value || typeof value !== "object" || Array.isArray(value) ||
    Object.keys(value).some((field) => !weddingFields.has(field))) {
    return { message: "Send only the wedding setup fields." };
  }

  const fields: WeddingFieldErrors = {};
  const data = value as Record<string, unknown>;
  const brideName = typeof data.brideName === "string" ? data.brideName.trim() : "";
  const groomName = typeof data.groomName === "string" ? data.groomName.trim() : "";
  const primaryDate = typeof data.primaryDate === "string" ? data.primaryDate : "";
  const timezone = typeof data.timezone === "string" ? data.timezone : "";
  const ownRole = data.ownRole === "bride" || data.ownRole === "groom" ? data.ownRole : null;
  if (!brideName || brideName.length > WEDDING_NAME_MAX_LENGTH) fields.brideName = "Enter the bride’s name (1–100 characters).";
  if (!groomName || groomName.length > WEDDING_NAME_MAX_LENGTH) fields.groomName = "Enter the groom’s name (1–100 characters).";
  if (!isCalendarDate(primaryDate)) fields.primaryDate = "Choose a valid wedding date.";
  if (!isTimeZone(timezone)) fields.timezone = "Choose a valid time zone.";
  if (!ownRole) fields.ownRole = "Choose your admin role.";
  if (!ownRole || Object.keys(fields).length) return { message: "Check the highlighted fields.", fields };

  return { input: { brideName, groomName, primaryDate, timezone, ownRole } };
}
