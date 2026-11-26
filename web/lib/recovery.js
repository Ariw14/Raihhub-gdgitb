import "server-only";

export const RESET_PATH = "/reset-password";
export const INVALID_RESET_LINK = "Link reset tidak valid atau sudah kedaluwarsa.";

export function recoveryCookieName(flow) {
  if (typeof flow !== "string" || !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(flow)) {
    return null;
  }
  return `rh_recovery_${flow}`;
}
