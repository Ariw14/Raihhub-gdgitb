// Tracker kunjungan halaman untuk analitik admin.
// Dipanggil di layout.js web Next.js agar setiap kunjungan tercatat ke Supabase.
// Menggunakan teknik upsert counter harian → tidak pernah boros row.

"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

const SESSION_KEY = "rh_sid";

function getSessionId() {
  if (typeof sessionStorage === "undefined") return null;
  let sid = sessionStorage.getItem(SESSION_KEY);
  if (!sid) {
    // Hash ringan: timestamp + random (tidak simpan PII)
    sid = Date.now().toString(36) + Math.random().toString(36).slice(2);
    sessionStorage.setItem(SESSION_KEY, sid);
  }
  return sid;
}

export function PageViewTracker() {
  const pathname = usePathname();
  const lastTracked = useRef(null);

  useEffect(() => {
    if (pathname === lastTracked.current) return;
    lastTracked.current = pathname;

    const sid = getSessionId();
    if (!sid) return;

    // Fire and forget – tidak blokir rendering
    fetch("/api/analytics/pageview", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path: pathname, sessionId: sid }),
    }).catch(() => {}); // Diam jika gagal (non-critical)
  }, [pathname]);

  return null;
}
