const ALLOWED_PROTOCOLS = new Set(["http:", "https:"]);

export function safeHttpUrl(raw) {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    return ALLOWED_PROTOCOLS.has(parsed.protocol) ? parsed.href : null;
  } catch {
    return null;
  }
}

export function safeHostLabel(raw, fallback = "sumber publik") {
  const valid = safeHttpUrl(raw);
  if (!valid) return fallback;
  try {
    return new URL(valid).host || fallback;
  } catch {
    return fallback;
  }
}
