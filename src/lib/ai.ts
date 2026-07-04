import { getStore } from "./store";
import { DEFAULT_MODEL } from "./defaults";
import { aiApiKey, aiBaseUrl } from "./config";

export class AIError extends Error {
  status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.name = "AIError";
    this.status = status;
  }
}

interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

async function resolveModel(): Promise<string> {
  try {
    const config = await getStore().getConfig();
    return config.model || DEFAULT_MODEL;
  } catch {
    return DEFAULT_MODEL;
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Call GapGPT (OpenAI-compatible chat completions API). */
export async function callChatCompletion(
  messages: ChatMessage[],
  opts: { temperature?: number; maxTokens?: number; model?: string } = {},
): Promise<string> {
  const apiKey = aiApiKey();
  if (!apiKey) {
    throw new AIError(
      "کلید GapGPT تنظیم نشده است. مقدار GAPGPT_API_KEY را در فایل .env.local قرار دهید.",
    );
  }
  const model = opts.model || (await resolveModel());
  const url = `${aiBaseUrl()}/chat/completions`;

  const MAX_ATTEMPTS = 4;
  let lastError: AIError | null = null;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 90_000);

    let res: Response;
    try {
      res = await fetch(url, {
        method: "POST",
        signal: controller.signal,
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model,
          messages,
          temperature: opts.temperature ?? 0.5,
          max_tokens: opts.maxTokens ?? 2048,
        }),
      });
    } catch (err) {
      clearTimeout(timeout);
      const isAbort = err instanceof Error && err.name === "AbortError";
      lastError = new AIError(
        isAbort
          ? "پاسخ هوش مصنوعی خیلی طول کشید. دوباره تلاش کنید."
          : "ارتباط با سرویس هوش مصنوعی برقرار نشد.",
      );
      if (attempt < MAX_ATTEMPTS) {
        await sleep(attempt * 1500);
        continue;
      }
      throw lastError;
    }
    clearTimeout(timeout);

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      const retryable = res.status === 429 || res.status >= 500;
      lastError = new AIError(
        `خطای سرویس هوش مصنوعی (${res.status}). ${text.slice(0, 160)}`,
        res.status,
      );
      if (retryable && attempt < MAX_ATTEMPTS) {
        await sleep(attempt * 2000);
        continue;
      }
      throw lastError;
    }

    const data = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const content = data.choices?.[0]?.message?.content;
    if (!content) {
      lastError = new AIError("پاسخ خالی از هوش مصنوعی دریافت شد.");
      if (attempt < MAX_ATTEMPTS) {
        await sleep(attempt * 1500);
        continue;
      }
      throw lastError;
    }
    return content;
  }

  throw lastError ?? new AIError("خطای ناشناخته در سرویس هوش مصنوعی.");
}

/** @deprecated Use callChatCompletion — kept for internal compatibility. */
export const callOpenRouter = callChatCompletion;

/**
 * Extract the first balanced JSON object/array from a raw model response that
 * may be wrapped in markdown code fences or surrounded by prose.
 */
export function extractJson(raw: string): string {
  let text = raw.trim();

  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) text = fence[1].trim();

  const startObj = text.indexOf("{");
  const startArr = text.indexOf("[");
  let start = -1;
  let open = "{";
  let close = "}";
  if (startObj === -1 && startArr === -1) return text;
  if (startArr === -1 || (startObj !== -1 && startObj < startArr)) {
    start = startObj;
    open = "{";
    close = "}";
  } else {
    start = startArr;
    open = "[";
    close = "]";
  }

  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = start; i < text.length; i++) {
    const ch = text[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    else if (ch === open) depth++;
    else if (ch === close) {
      depth--;
      if (depth === 0) return text.slice(start, i + 1);
    }
  }
  return text.slice(start);
}

/**
 * Call the model and parse a JSON response, retrying once if parsing fails.
 */
export async function callJson<T>(
  messages: ChatMessage[],
  opts: { temperature?: number; maxTokens?: number; model?: string } = {},
): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    const raw = await callChatCompletion(messages, opts);
    try {
      return JSON.parse(extractJson(raw)) as T;
    } catch (err) {
      lastErr = err;
    }
  }
  throw new AIError(
    "پاسخ هوش مصنوعی قابل پردازش نبود (JSON نامعتبر). دوباره تلاش کنید." +
      (lastErr instanceof Error ? "" : ""),
  );
}

/** Replace {{key}} placeholders in a template. */
export function renderTemplate(
  template: string,
  vars: Record<string, string>,
): string {
  return template.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, key: string) =>
    key in vars ? vars[key] : `{{${key}}}`,
  );
}
