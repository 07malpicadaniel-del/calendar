import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false,
  experimental: { useTypeScriptCli: false },
  outputFileTracingIncludes: {
    "/api/gifts/*": ["./content/*.jpeg"],
  },
};

export default config;
