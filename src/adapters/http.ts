import { type Env, interpolateEnv } from "../env.js";
import type { Target } from "../types.js";
import { AdapterError, parseAgentResponse } from "./response.js";

export interface HttpTargetConfig {
  http: string;
  headers: Record<string, string>;
}

export const MAX_RESPONSE_BYTES = 10 * 1024 * 1024;

/** Origin and path only, so tokens passed as query parameters never reach logs or reports. */
export function redactUrl(raw: string): string {
  const url = new URL(raw);
  return `${url.origin}${url.pathname}`;
}

async function readBody(response: Response, source: string): Promise<string> {
  const declared = Number(response.headers.get("content-length") ?? "0");
  if (declared > MAX_RESPONSE_BYTES) {
    await response.body?.cancel();
    throw new AdapterError(
      `${source} sent ${declared} bytes, more than the ${MAX_RESPONSE_BYTES} limit`,
    );
  }
  const text = await response.text();
  if (Buffer.byteLength(text) > MAX_RESPONSE_BYTES) {
    throw new AdapterError(`${source} sent more than the ${MAX_RESPONSE_BYTES} byte limit`);
  }
  return text;
}

function snippet(text: string): string {
  const flat = text.replace(/\s+/g, " ").trim();
  return flat.length > 200 ? `${flat.slice(0, 200)}...` : flat;
}

export function createHttpTarget(config: HttpTargetConfig, env: Env = process.env): Target {
  const headers: Record<string, string> = {
    "content-type": "application/json",
    accept: "application/json",
  };
  for (const [name, value] of Object.entries(config.headers)) {
    headers[name.toLowerCase()] = interpolateEnv(value, env, `header "${name}"`);
  }
  const description = `POST ${redactUrl(config.http)}`;

  return {
    description,
    async invoke(input, signal) {
      const response = await fetch(config.http, {
        method: "POST",
        headers,
        body: JSON.stringify({ input }),
        signal,
        redirect: "error",
      });
      const text = await readBody(response, description);
      if (!response.ok) {
        const body = snippet(text);
        throw new AdapterError(
          `${description} answered HTTP ${response.status}${body ? `: ${body}` : ""}`,
        );
      }
      let json: unknown;
      try {
        json = JSON.parse(text);
      } catch {
        throw new AdapterError(`${description} did not return JSON: ${snippet(text)}`);
      }
      return parseAgentResponse(json, description);
    },
  };
}
