// Diimpor paling awal oleh server.js: modul lain membaca process.env saat di-load.
// Sumber utama: raihhub/.env.local (dipakai bersama web/). Fallback: scraper/.env.
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const here = path.dirname(fileURLToPath(import.meta.url));

if (process.env.VERCEL !== "1") dotenv.config({
  path: [path.resolve(here, "../../.env.local"), path.resolve(here, "../.env")],
  quiet: true,
});
