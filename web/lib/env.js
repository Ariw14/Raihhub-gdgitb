import "server-only";
import path from "node:path";
import { loadEnvFile } from "node:process";

// Next dijalankan dari web/. Baca env bersama tanpa bergantung pada cache
// pemuatan env Next atau lokasi modul setelah bundling.
try {
  loadEnvFile(path.resolve(process.cwd(), "../.env.local"));
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}
