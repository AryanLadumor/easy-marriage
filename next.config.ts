import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
  logging: {
    incomingRequests: {
      ignore: [
        /^\/invite(?:[/?]|$)/,
        /^\/api\/public\/invitations(?:[/?]|$)/,
        /^\/api\/auth\/verify-email(?:\?|$)/,
        /^\/(?:api\/(?:public\/)?)?member-invitations\/[A-Za-z0-9_-]{43}(?:[/?]|$)/,
      ],
    },
  },
  async headers() {
    return [
      "/invite/:path*",
      "/api/public/invitations/:path*",
      "/api/guests/:guestId/invitation-link",
      "/member-invitations/:path*",
      "/api/member-invitations/:path*",
      "/api/public/member-invitations/:path*",
    ].map(source => ({
      source,
      headers: [
        { key: "Referrer-Policy", value: "no-referrer" },
        { key: "Cache-Control", value: "private, no-store" },
        { key: "X-Robots-Tag", value: "noindex" },
      ],
    }));
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
