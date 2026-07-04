/**
 * Identity layer — MVP uses anonymous localStorage user id.
 * Future: OTP / email session without changing call sites.
 */

export const USER_STORAGE_KEY = "miras_user_id";
/** @deprecated Use USER_STORAGE_KEY — kept for migration from dsu_user_id */
export const LEGACY_USER_STORAGE_KEY = "dsu_user_id";

export interface IdentityContext {
  userId: string | null;
  isAuthenticated: boolean;
}

/** Server-side: extract user id from request body or header. */
export function userIdFromBody(body: { userId?: string }): string | null {
  return body.userId?.trim() || null;
}

/** Client migration helper — reads miras key, falls back to legacy dsu key. */
export function readStoredUserId(): string | null {
  if (typeof window === "undefined") return null;
  return (
    window.localStorage.getItem(USER_STORAGE_KEY) ||
    window.localStorage.getItem(LEGACY_USER_STORAGE_KEY)
  );
}

export function writeStoredUserId(id: string): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(USER_STORAGE_KEY, id);
  window.localStorage.removeItem(LEGACY_USER_STORAGE_KEY);
}

export function clearStoredUserId(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(USER_STORAGE_KEY);
  window.localStorage.removeItem(LEGACY_USER_STORAGE_KEY);
}
