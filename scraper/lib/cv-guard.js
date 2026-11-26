export const MAX_CV_BYTES = 2 * 1024 * 1024;
const UUID_RE = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export class CvValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = "CvValidationError";
  }
}

export function isUserCvPath(userId, cvPath) {
  if (typeof userId !== "string" || !UUID_RE.test(userId)) return false;
  if (typeof cvPath !== "string") return false;
  const prefix = `${userId}/`;
  if (!cvPath.startsWith(prefix)) return false;
  const file = cvPath.slice(prefix.length);
  return file === "cv.pdf" || (file.endsWith(".pdf") && UUID_RE.test(file.slice(0, -4)));
}

export function assertValidPdfBuffer(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0 || buffer.length > MAX_CV_BYTES) {
    throw new CvValidationError("Ukuran file CV tidak valid (maksimal 2 MB).");
  }
  if (buffer.subarray(0, 5).toString("latin1") !== "%PDF-") {
    throw new CvValidationError("File CV harus berformat PDF yang valid.");
  }
}
