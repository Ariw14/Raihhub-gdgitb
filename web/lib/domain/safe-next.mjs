const CONTROL_CHAR_RE = /[\u0000-\u001f\u007f]/;
const DUMMY_ORIGIN = "http://raihhub.local";

export function safeNext(next, fallback = "/home") {
  if (typeof next !== "string" || !next.startsWith("/")) return fallback;
  if (next.startsWith("//") || next.includes("\\") || CONTROL_CHAR_RE.test(next)) return fallback;
  try {
    const parsed = new URL(next, DUMMY_ORIGIN);
    if (parsed.origin !== DUMMY_ORIGIN || !parsed.pathname.startsWith("/")) return fallback;
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}
