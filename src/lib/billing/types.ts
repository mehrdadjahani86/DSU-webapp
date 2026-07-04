/** Subscription types — infrastructure only; billing disabled in MVP. */

export type SubscriptionPlan = "free" | "monthly" | "quarterly" | "annual";
export type SubscriptionStatus = "none" | "active" | "expired" | "cancelled";

export interface Subscription {
  plan: SubscriptionPlan;
  status: SubscriptionStatus;
  expiresAt: string | null;
  startedAt?: string;
}

export interface Entitlements {
  /** All courses unlocked when true (MVP default). */
  fullAccess: boolean;
  /** Number of free chapters before paywall (when billing enabled). */
  freeChaptersCompleted: number;
}

export const DEFAULT_ENTITLEMENTS: Entitlements = {
  fullAccess: true,
  freeChaptersCompleted: 999,
};

export const DEFAULT_SUBSCRIPTION: Subscription = {
  plan: "free",
  status: "none",
  expiresAt: null,
};
