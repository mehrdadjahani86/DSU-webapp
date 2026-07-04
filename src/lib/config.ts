/** Runtime feature flags and app config from environment. */

export function isBillingEnabled(): boolean {
  return process.env.BILLING_ENABLED === "true";
}

export function appPublicUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
}

export function databaseUrl(): string {
  return process.env.DATABASE_URL || "file:./data/miras.db";
}

/** GapGPT (OpenAI-compatible) API settings. */
export function aiApiKey(): string | undefined {
  return process.env.GAPGPT_API_KEY || process.env.OPENROUTER_API_KEY;
}

export function aiBaseUrl(): string {
  return (
    process.env.GAPGPT_BASE_URL ||
    process.env.OPENROUTER_BASE_URL ||
    "https://api.gapgpt.app/v1"
  ).replace(/\/$/, "");
}

export function aiDefaultModel(): string {
  return (
    process.env.GAPGPT_MODEL ||
    process.env.OPENROUTER_MODEL ||
    "deepseek-v4-flash"
  );
}
