// API route: POST /api/analytics/pageview
// Mencatat kunjungan halaman ke Supabase (upsert counter harian, bukan baris baru)

import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

// Gunakan service role untuk melewati RLS (tabel daily_analytics hanya bisa diakses server)
function adminClient() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

// Daftar path yang tidak perlu dilacak
const SKIP_PATHS = new Set(["/api", "/_next", "/favicon", "/icon"]);

export async function POST(request) {
  try {
    const { path, sessionId } = await request.json();

    // Validasi input
    if (typeof path !== "string" || path.length > 200) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }
    if (typeof sessionId !== "string" || sessionId.length > 100) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    // Skip path yang tidak relevan
    if ([...SKIP_PATHS].some((skip) => path.startsWith(skip))) {
      return NextResponse.json({ ok: true });
    }

    const db = adminClient();
    if (!db) return NextResponse.json({ ok: false }, { status: 503 });

    // Panggil fungsi Supabase yang menangani upsert counter
    await db.rpc("record_page_view", {
      p_path: path,
      p_session_id: sessionId,
    });

    return NextResponse.json({ ok: true });
  } catch {
    // Non-critical – jangan crash aplikasi utama
    return NextResponse.json({ ok: false }, { status: 200 });
  }
}
