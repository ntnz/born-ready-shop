import type { NextConfig } from "next";

const config: NextConfig = {
  // better-sqlite3 is a native module, don't let next try to bundle it
  serverExternalPackages: ["better-sqlite3"],
  // stop next dev writing an AGENTS.md into the project
  agentRules: false,
  // used to be /bands, keep old links working
  async redirects() {
    return [
      { source: "/bands", destination: "/artists", permanent: true },
      { source: "/bands/:slug", destination: "/artists/:slug", permanent: true },
    ];
  },
  experimental: {
    agentUpgrade: false,
    serverActions: {
      bodySizeLimit: "10mb", // photo uploads
    },
  },
};

export default config;
