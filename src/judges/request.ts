import { JudgeError } from "./verdict.js";

export interface RequestOptions {
  /** Extra attempts after the first one, only for rate limits and server errors. */
  retries?: number;
  timeoutMs?: number;
  sleep?: (ms: number) => Promise<void>;
}

const RETRYABLE = new Set([408, 429, 500, 502, 503, 504, 529]);
const MAX_DELAY_MS = 10_000;

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function retryDelay(response: Response, attempt: number): number {
  const header = Number(response.headers.get("retry-after"));
  const delay = Number.isFinite(header) && header > 0 ? header * 1000 : 500 * 2 ** attempt;
  return Math.min(delay, MAX_DELAY_MS);
}

/**
 * POSTs JSON to a model API. Error messages carry the status and the
 * provider's own error text but never the request headers, which hold the key.
 */
export async function postJson(
  provider: string,
  url: string,
  headers: Record<string, string>,
  body: unknown,
  options: RequestOptions = {},
): Promise<unknown> {
  const { retries = 2, timeoutMs = 60_000, sleep = wait } = options;
  for (let attempt = 0; ; attempt++) {
    const response = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json", ...headers },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
      redirect: "error",
    });
    if (response.ok) {
      try {
        return await response.json();
      } catch {
        throw new JudgeError(`${provider} returned a body that is not JSON`);
      }
    }
    if (attempt < retries && RETRYABLE.has(response.status)) {
      await response.body?.cancel();
      await sleep(retryDelay(response, attempt));
      continue;
    }
    const text = (await response.text()).replace(/\s+/g, " ").slice(0, 300);
    throw new JudgeError(`${provider} answered HTTP ${response.status}${text ? `: ${text}` : ""}`);
  }
}
