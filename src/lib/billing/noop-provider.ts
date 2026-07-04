import type { Subscription } from "./types";

/** Placeholder payment provider — no-op until a real gateway is wired. */
export interface PaymentProvider {
  createCheckout(userId: string, plan: string): Promise<{ url: string }>;
  verifyPayment(reference: string): Promise<Subscription | null>;
}

export const noopPaymentProvider: PaymentProvider = {
  async createCheckout() {
    throw new Error("پرداخت هنوز فعال نشده است.");
  },
  async verifyPayment() {
    return null;
  },
};
