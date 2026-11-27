import { NextResponse } from "next/server";
import { clearSession } from "@/lib/session";

// Dipanggil saat admin keluar dari panel scraper: sesi web utama ikut dihapus,
// kalau tidak /login akan langsung mengalihkan admin kembali ke panel.
export async function GET() {
  await clearSession();
  return new NextResponse(null, { status: 307, headers: { Location: "/login?keluar=1", "Cache-Control": "private, no-store" } });
}
