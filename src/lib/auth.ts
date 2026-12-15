import "server-only";

import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { getAuthConfig } from "./auth-config";
import { getMongoConnection } from "./mongodb";
import { INVALID_SIGNUP_NAME, normalizeSignupName } from "./signup-name";
import { sendTransactionalEmail } from "./transactional-email";
import { acceptInvitationPath, canRegisterInvitedMember, invitationLoginPath } from "@/modules/weddings/member-invitation-store";

function verificationLink(url: string) {
  const verifyURL = new URL(url);
  const callback = verifyURL.searchParams.get("callbackURL");
  verifyURL.searchParams.set("callbackURL",
    callback === invitationLoginPath || callback === acceptInvitationPath ? invitationLoginPath : "/login");
  return verifyURL.href;
}

async function createAuth(config: NonNullable<ReturnType<typeof getAuthConfig>>) {
  const { client, db } = await getMongoConnection(config);
  const emailAvailable = config.emailDelivery.outbox || config.emailDelivery.resend;
  return betterAuth({
    appName: "EasyMarriage",
    baseURL: config.baseURL,
    secret: config.secret,
    database: mongodbAdapter(db, { client }),
    emailAndPassword: {
      enabled: true,
      disableSignUp: !emailAvailable,
      requireEmailVerification: true,
      autoSignIn: false,
      minPasswordLength: 8,
      maxPasswordLength: 128,
    },
    databaseHooks: {
      user: {
        create: {
          before: async (user, context) => {
            if (!config.localSignup && !(await canRegisterInvitedMember(user.email, context?.headers ?? context?.request?.headers))) {
              throw new APIError("FORBIDDEN", { message: "Open a pending wedding member invitation before creating an account." });
            }
            const name = normalizeSignupName(user.name);
            if (name === null) throw APIError.from("BAD_REQUEST", INVALID_SIGNUP_NAME);
            return { data: { ...user, name } };
          },
        },
      },
    },
    emailVerification: emailAvailable
      ? {
          sendOnSignUp: true,
          sendOnSignIn: true,
          sendVerificationEmail: async ({ user, url }) => {
            try {
              await sendTransactionalEmail({
                kind: "verification",
                to: user.email,
                subject: "Verify your EasyMarriage email",
                text: `Verify your email to continue to EasyMarriage.\n\n${verificationLink(url)}`,
              }, config.emailDelivery);
            } catch {
              // Keep public verification responses generic for addresses with or without accounts.
              console.error("EasyMarriage could not complete verification email delivery.");
            }
          },
        }
      : undefined,
    // Direct requests have no trusted proxy address. Better Auth uses a shared
    // per-path limit when it cannot obtain a trusted client IP.
    advanced: { ipAddress: { ipAddressHeaders: [] } },
    rateLimit: { enabled: true },
  });
}

let authPromise: ReturnType<typeof createAuth> | undefined;

export async function getAuth() {
  const config = getAuthConfig();
  if (!config) return null;

  authPromise ??= createAuth(config).catch((error: unknown) => {
    authPromise = undefined;
    throw error;
  });
  return authPromise;
}
