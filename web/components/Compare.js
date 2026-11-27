"use client";

// Pilihan "Bandingkan" disimpan di localStorage (kenyamanan per-viewer, maks 3).
// useSyncExternalStore + snapshot server [] → tanpa hydration mismatch.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSyncExternalStore } from "react";
import { CompareIcon, XIcon } from "./Icons";

const KEY = "raihhub-compare";
export const COMPARE_MAX = 3;
const EMPTY = [];

let cacheRaw = null;
let cacheValue = EMPTY;
const listeners = new Set();

function notifyListeners() {
  for (const listener of listeners) listener();
}

function read() {
  try {
    const raw = localStorage.getItem(KEY) || "[]";
    if (raw !== cacheRaw) {
      cacheRaw = raw;
      const parsed = JSON.parse(raw);
      cacheValue = Array.isArray(parsed) ? parsed.filter((x) => typeof x === "string").slice(0, COMPARE_MAX) : EMPTY;
    }
  } catch {
    cacheValue = EMPTY;
  }
  return cacheValue;
}

function write(ids) {
  try {
    localStorage.setItem(KEY, JSON.stringify(ids));
  } catch {
    // Penyimpanan diblokir: pilihan tidak bertahan, fitur lain tetap jalan.
  }
  cacheRaw = JSON.stringify(ids);
  cacheValue = ids;
  notifyListeners();
}

function onExternalStorage() {
  notifyListeners();
}

function subscribe(callback) {
  if (listeners.size === 0) {
    window.addEventListener("storage", onExternalStorage);
  }
  listeners.add(callback);
  return () => {
    listeners.delete(callback);
    if (listeners.size === 0) {
      window.removeEventListener("storage", onExternalStorage);
    }
  };
}

const useCompare = () => useSyncExternalStore(subscribe, read, () => EMPTY);

export function CompareToggle({ id }) {
  const ids = useCompare();
  const on = ids.includes(id);
  const full = !on && ids.length >= COMPARE_MAX;

  return (
    <button
      type="button"
      aria-pressed={on}
      disabled={full}
      title={full ? `Maksimal ${COMPARE_MAX} peluang` : undefined}
      onClick={() => write(on ? ids.filter((x) => x !== id) : [...ids, id])}
      className={`btn min-h-9 px-2.5 text-xs sm:min-h-tap sm:px-3 sm:text-sm ${
        on
          ? "border-accent/40 bg-accent-soft text-accent"
          : "border-line bg-raised text-muted hover:border-line-strong hover:text-ink"
      }`}
    >
      <CompareIcon width={16} height={16} />
      <span className="sm:hidden">{on ? "Dipilih" : "Banding"}</span>
      <span className="hidden sm:inline">{on ? "Dibandingkan" : "Bandingkan"}</span>
    </button>
  );
}

export function CompareTray() {
  const ids = useCompare();
  const router = useRouter();
  if (ids.length === 0) return null;

  return (
    <div
      role="region"
      aria-label="Perbandingan peluang"
      className="fixed inset-x-0 bottom-[calc(4.75rem+var(--safe-bottom))] z-20 flex justify-center px-gutter motion-safe:animate-enter md:bottom-6"
    >
      <div className="flex items-center gap-2 rounded-outer border border-line bg-raised py-2 pl-4 pr-2 shadow-lg shadow-ink/10">
        <p className="text-sm">
          <span className="tabular font-semibold">{ids.length}</span>/{COMPARE_MAX} dipilih
        </p>
        <Link
          href={`/compare?ids=${ids.join(",")}`}
          aria-disabled={ids.length < 2}
          className={`btn btn-primary px-3 ${ids.length < 2 ? "pointer-events-none opacity-60" : ""}`}
        >
          Bandingkan
        </Link>
        <button type="button" onClick={() => {
            write([]);
            router.push("/explore");
          }}
          aria-label="Kosongkan perbandingan dan kembali ke Jelajah" className="btn btn-quiet btn-icon">
          <XIcon width={16} height={16} />
        </button>
      </div>
    </div>
  );
}
