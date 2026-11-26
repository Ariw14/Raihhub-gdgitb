export const NOTICE_CODES = Object.freeze({
  CV_PARSE_FAILED: "cv_parse_failed",
  CV_UPLOAD_FAILED: "cv_upload_failed",
});

const NOTICE_MESSAGES = Object.freeze({
  [NOTICE_CODES.CV_PARSE_FAILED]:
    "CV tersimpan, tetapi belum berhasil diproses otomatis. Kamu bisa klik Proses ulang CV di halaman Profil.",
  [NOTICE_CODES.CV_UPLOAD_FAILED]:
    "Profil tersimpan, tetapi CV gagal diunggah. Silakan unggah ulang di halaman Profil.",
});

export function resolveNotice(code) {
  if (typeof code !== "string") return null;
  return Object.hasOwn(NOTICE_MESSAGES, code) ? NOTICE_MESSAGES[code] : null;
}
