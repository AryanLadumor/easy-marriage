import type { MembershipRole } from "./wedding-input";

export const roleLabels: Record<MembershipRole, string> = { admin: "Admin", manager: "Manager" };
export const roleDescriptions: Record<MembershipRole, string> = {
  admin: "Can plan the wedding, invite members, change roles, and remove access.",
  manager: "Can help plan the wedding and edit wedding details.",
};

export function readMemberRole(value: unknown): MembershipRole | null {
  if (value === "admin" || value === "ADMIN") return "admin";
  if (value === "manager" || value === "MANAGER") return "manager";
  return null;
}

export function normalizeMemberEmail(value: unknown) {
  const email = typeof value === "string" ? value.trim().toLowerCase() : "";
  return email.length <= 254 && /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email) ? email : null;
}
