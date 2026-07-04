import { isBillingEnabled } from "./config";
import {
  DEFAULT_ENTITLEMENTS,
  DEFAULT_SUBSCRIPTION,
  type Entitlements,
  type Subscription,
} from "./billing/types";
import type { User } from "./types";

export type AccessResource =
  | { type: "lesson"; stageOrder: number }
  | { type: "stage_exam"; stageOrder: number }
  | { type: "certificate" };

/** Free chapters before paywall when billing is on. */
const FREE_CHAPTERS_WHEN_BILLING = 1;

function getSubscription(user: User): Subscription {
  return user.subscription ?? DEFAULT_SUBSCRIPTION;
}

function getEntitlements(user: User): Entitlements {
  return user.entitlements ?? DEFAULT_ENTITLEMENTS;
}

/**
 * Server-side access gate. MVP: always allows (billing disabled).
 * When BILLING_ENABLED=true, gates content after first chapter.
 */
export function canAccess(user: User | undefined, resource: AccessResource): boolean {
  if (!user) return false;
  if (!isBillingEnabled()) return true;

  const ent = getEntitlements(user);
  if (ent.fullAccess) return true;

  const sub = getSubscription(user);
  if (sub.status === "active" && sub.expiresAt) {
    if (new Date(sub.expiresAt) > new Date()) return true;
  }

  const order =
    resource.type === "certificate"
      ? Infinity
      : resource.stageOrder;

  return order <= FREE_CHAPTERS_WHEN_BILLING;
}

export function accessDeniedMessage(): string {
  return "برای ادامه مسیر، اشتراک فعال لازم است.";
}
