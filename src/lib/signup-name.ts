export const SIGNUP_NAME_MAX_LENGTH = 100;
export const INVALID_SIGNUP_NAME = {
  code: "INVALID_SIGNUP_NAME",
  message: `Enter a full name between 1 and ${SIGNUP_NAME_MAX_LENGTH} characters.`,
};

export function normalizeSignupName(value: string) {
  const name = value.trim();
  return name.length > 0 && name.length <= SIGNUP_NAME_MAX_LENGTH ? name : null;
}
