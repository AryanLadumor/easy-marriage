import "server-only";

import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { MongoClient } from "mongodb";
import { getAuthConfig } from "./auth-config";
import { INVALID_SIGNUP_NAME, normalizeSignupName } from "./signup-name";

async function writeDevelopmentVerification(email: string, url: string) {
  const inbox = join(process.cwd(), ".auth-mail");
  const file = createHash("sha256").update(email).digest("hex") + ".txt";
  const verifyURL = new URL(url);
  verifyURL.searchParams.set("callbackURL", "/login");
  await mkdir(inbox, { recursive: true, mode: 0o700 });
  await writeFile(join(inbox, file), `To: ${email}\n\nVerify your EasyMarriage email:\n${verifyURL.href}\n`, { mode: 0o600 });
}

async function createAuth(config: NonNullable<ReturnType<typeof getAuthConfig>>) {
  const client = new MongoClient(config.mongoURI, { maxPoolSize: 10, serverSelectionTimeoutMS: 5000 });

  try {
    await client.connect();
    return betterAuth({
      appName: "EasyMarriage",
      baseURL: config.baseURL,
      secret: config.secret,
      database: mongodbAdapter(client.db(config.databaseName), { client }),
      emailAndPassword: {
        enabled: true,
        disableSignUp: !config.localSignup,
        requireEmailVerification: true,
        autoSignIn: false,
        minPasswordLength: 8,
        maxPasswordLength: 128,
      },
      databaseHooks: {
        user: {
          create: {
            before: async (user) => {
              const name = normalizeSignupName(user.name);
              if (name === null) throw APIError.from("BAD_REQUEST", INVALID_SIGNUP_NAME);
              return { data: { ...user, name } };
            },
          },
        },
      },
      emailVerification: config.localSignup
        ? {
            sendOnSignUp: true,
            sendOnSignIn: true,
            sendVerificationEmail: async ({ user, url }) => {
              await writeDevelopmentVerification(user.email, url);
            },
          }
        : undefined,
      // Direct requests have no trusted proxy address. Better Auth uses a shared
      // per-path limit when it cannot obtain a trusted client IP.
      advanced: { ipAddress: { ipAddressHeaders: [] } },
      rateLimit: { enabled: true },
    });
  } catch (error) {
    await client.close();
    throw error;
  }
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
