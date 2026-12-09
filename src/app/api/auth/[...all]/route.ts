import { getAuth } from "@/lib/auth";

export const runtime = "nodejs";

async function handleAuth(request: Request) {
  let auth;
  try {
    auth = await getAuth();
  } catch {
    console.error("EasyMarriage authentication could not initialize.");
  }

  if (!auth) {
    return Response.json(
      { code: "AUTH_UNAVAILABLE", message: "Authentication is temporarily unavailable." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  const response = await auth.handler(request);
  const retryAfter = response.status === 429 ? response.headers.get("X-Retry-After") : null;
  if (retryAfter && !response.headers.has("Retry-After")) {
    const headers = new Headers(response.headers);
    headers.set("Retry-After", retryAfter);
    return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
  }
  return response;
}

export { handleAuth as GET, handleAuth as POST };
