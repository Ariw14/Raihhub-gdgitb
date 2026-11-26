export const ok = (value) => ({ ok: true, value });

export const err = (code, message, details = {}) => ({ ok: false, error: { code, message, details } });
