// API route: POST /api/analytics/pageview
// Mencatat kunjungan halaman ke Supabase (upsert counter harian, bukan baris baru)

import "@/lib/env.js";
import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

// Gunakan service role untuk melewati RLS (tabel daily_analytics hanya bisa diakses server)
function adminClient() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

const UUID_RE = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi;

/** /opportunities/<uuid> → /opportunities/:id agar satu halaman detail = satu baris analitik. */
function normalizePath(raw) {
  const path = raw.split(/[?#]/)[0].replace(UUID_RE, ":id").replace(/\/{2,}/g, "/");
  return path.length > 1 ? path.replace(/\/$/, "") : path;
}

// Daftar path yang tidak perlu dilacak
const SKIP_PATHS = new Set(["/api", "/_next", "/favicon", "/icon"]);

export async function POST(request) {
  const origin = request.headers.get("origin");
  if (origin) {
    try {
      if (new URL(origin).host !== request.nextUrl.host) {
        return NextResponse.json({ ok: false }, { status: 403 });
      }
    } catch {
      return NextResponse.json({ ok: false }, { status: 403 });
    }
  }

  try {
    const { path, sessionId } = await request.json();

    // Validasi input
    if (typeof path !== "string" || !path.startsWith("/") || path.length > 200) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }
    if (typeof sessionId !== "string" || sessionId.length < 8 || sessionId.length > 100) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    // Skip path yang tidak relevan
    if ([...SKIP_PATHS].some((skip) => path.startsWith(skip))) {
      return NextResponse.json({ ok: true });
    }

    const db = adminClient();
    if (!db) return NextResponse.json({ ok: false }, { status: 503 });

    // Panggil fungsi Supabase yang menangani upsert counter
    // Hash ID sesi: yang tersimpan tidak bisa dipetakan balik ke browser pengunjung.
    await db.rpc("record_page_view", {
      p_path: normalizePath(path),
      p_session_id: crypto.createHash("sha256").update(sessionId).digest("hex").slice(0, 32),
    });

    return NextResponse.json({ ok: true });
  } catch {
    // Non-critical – jangan crash aplikasi utama
    return NextResponse.json({ ok: false }, { status: 200 });
  }
}
