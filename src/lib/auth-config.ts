import "server-only";
import { getEmailDelivery } from "./transactional-email";

const loopbackHosts = new Set(["localhost", "127.0.0.1", "[::1]"]);

export function getAuthConfig() {
  const { MONGODB_URI, MONGODB_DB_NAME, BETTER_AUTH_SECRET, BETTER_AUTH_URL } = process.env;
  if (
    !MONGODB_URI || !/^mongodb(?:\+srv)?:\/\//.test(MONGODB_URI) ||
    !MONGODB_DB_NAME || !BETTER_AUTH_SECRET || BETTER_AUTH_SECRET.length < 32 ||
    !BETTER_AUTH_URL
  ) {
    return null;
  }

  let url: URL;
  try {
    url = new URL(BETTER_AUTH_URL);
  } catch {
    return null;
  }

  const loopback = loopbackHosts.has(url.hostname);
  if (
    (url.protocol !== "https:" && !(loopback && url.protocol === "http:")) ||
    url.username || url.password || url.pathname !== "/" || url.search || url.hash
  ) {
    return null;
  }

  const development = process.env.NODE_ENV === "development";
  const emailDelivery = getEmailDelivery(development, loopback);
  return {
    mongoURI: MONGODB_URI,
    databaseName: MONGODB_DB_NAME,
    secret: BETTER_AUTH_SECRET,
    baseURL: url.origin,
    localSignup: development && loopback && (emailDelivery.outbox || emailDelivery.resend),
    emailDelivery,
  };
}

export function getAuthAvailability(signup = false, invitation = false) {
  const config = getAuthConfig();
  if (!config) return "unconfigured";
  if (signup && !(config.emailDelivery.outbox || config.emailDelivery.resend)) return "signup-closed";
  if (signup && !config.localSignup && !invitation) return "signup-closed";
  return "ready";
}
