import path from "node:path";
import { fileURLToPath } from "node:url";
import nextEnv from "@next/env";

const here = path.dirname(fileURLToPath(import.meta.url));

// Env dipakai bersama scraper: raihhub/.env.local. Variabel tanpa awalan NEXT_PUBLIC_
// hanya tersedia di server, jadi service role key tidak pernah masuk bundle browser.
nextEnv.loadEnvConfig(path.resolve(here, ".."));

/** @type {import('next').NextConfig} */
const nextConfig = {
  turbopack: { root: here },
  experimental: {
    serverActions: { bodySizeLimit: "6mb" },
  },
};

export default nextConfig;
