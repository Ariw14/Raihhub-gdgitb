import "server-only";
import * as nextEnv from "@next/env";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Dimuat di setiap modul server yang butuh rahasia. Dev server Next tidak selalu
// mewarisi env dari next.config, jadi file raihhub/.env.local dibaca langsung di sini.
const here = path.dirname(fileURLToPath(import.meta.url));
const loadEnvConfig = nextEnv.loadEnvConfig ?? nextEnv.default?.loadEnvConfig;
loadEnvConfig(path.resolve(here, "../.."), process.env.NODE_ENV !== "production");
