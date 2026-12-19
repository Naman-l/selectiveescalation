import OpenAI from "openai";
import type {
  ChatCompletion,
  ChatCompletionCreateParamsNonStreaming,
} from "openai/resources/chat/completions";
import type { ProviderName } from "../types.js";

export const PROVIDER_BASE_URLS: Record<ProviderName, string> = {
  gemini: "https://generativelanguage.googleapis.com/v1beta/openai/",
  openrouter: "https://openrouter.ai/api/v1",
  openai: "https://api.openai.com/v1",
};

export const DEFAULT_DELAY_MS: Record<ProviderName, number> = {
  gemini: 1000,
  openrouter: 3500, // Stays safely under OpenRouter :free 20 RPM cap (~17 RPM max)
  openai: 500,
};

const ENV_KEY_BY_PROVIDER: Record<ProviderName, string> = {
  gemini: "GEMINI_API_KEY",
  openrouter: "OPENROUTER_API_KEY",
  openai: "OPENAI_API_KEY",
};

export interface LlmClientOptions {
  provider: ProviderName;
  delayMs?: number;
  maxRetries?: number;
  apiKey?: string;
  baseURL?: string;
}

export interface RateLimitedLlmClient {
  provider: ProviderName;
  delayMs: number;
  createChatCompletion: (
    params: ChatCompletionCreateParamsNonStreaming,
  ) => Promise<ChatCompletion>;
  getCallCount: () => number;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getRetryDelayMs(err: unknown, attempt: number, baseDelayMs: number): number {
  if (typeof err === "object" && err !== null && "headers" in err) {
    const headers = (err as { headers?: Record<string, string | undefined> }).headers;
    const retryAfter = headers?.["retry-after"];
    if (retryAfter) {
      const seconds = Number(retryAfter);
      if (!Number.isNaN(seconds) && seconds > 0) {
        return Math.ceil(seconds * 1000);
      }
    }
  }
  return Math.max(baseDelayMs, 4000) * Math.pow(2, attempt);
}

function isRetryableError(err: unknown): boolean {
  if (typeof err === "object" && err !== null && "status" in err) {
    const status = (err as { status?: number }).status;
    return status === 429 || status === 502 || status === 503 || status === 504;
  }
  return false;
}

export function createLlmClient(options: LlmClientOptions): RateLimitedLlmClient {
  const { provider } = options;
  const envVarName = ENV_KEY_BY_PROVIDER[provider];
  const apiKey = options.apiKey ?? process.env[envVarName];

  if (!apiKey) {
    throw new Error(
      `Missing ${envVarName} in environment. Add it to .env before running provider "${provider}".`,
    );
  }

  const baseURL =
    options.baseURL ??
    (provider === "openai"
      ? process.env["OPENAI_BASE_URL"] ?? PROVIDER_BASE_URLS.openai
      : PROVIDER_BASE_URLS[provider]);

  const delayMs = options.delayMs ?? DEFAULT_DELAY_MS[provider];
  const maxRetries = options.maxRetries ?? 2;

  const client = new OpenAI({
    apiKey,
    baseURL,
    // Disable SDK internal retries so our rate-limit budget & pacing stay exact
    maxRetries: 0,
    defaultHeaders:
      provider === "openrouter"
        ? {
            "HTTP-Referer": "https://github.com/selective-escalation-benchmark",
            "X-Title": "Selective Escalation Benchmark",
          }
        : undefined,
  });

  let lastRequestAt = 0;
  let totalCalls = 0;

  async function createChatCompletion(
    params: ChatCompletionCreateParamsNonStreaming,
  ): Promise<ChatCompletion> {
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      const now = Date.now();
      const elapsed = now - lastRequestAt;
      if (lastRequestAt > 0 && elapsed < delayMs) {
        await sleep(delayMs - elapsed);
      }

      lastRequestAt = Date.now();
      totalCalls += 1;

      try {
        return await client.chat.completions.create(params);
      } catch (err) {
        if (attempt < maxRetries && isRetryableError(err)) {
          const waitMs = getRetryDelayMs(err, attempt, delayMs);
          console.warn(
            `  [rate-limit/retry] ${provider} returned retryable error (attempt ${attempt + 1}/${maxRetries}); waiting ${Math.round(waitMs / 1000)}s...`,
          );
          await sleep(waitMs);
          continue;
        }
        throw err;
      }
    }

    throw new Error("Unreachable retry loop exit.");
  }

  return {
    provider,
    delayMs,
    createChatCompletion,
    getCallCount: () => totalCalls,
  };
}
