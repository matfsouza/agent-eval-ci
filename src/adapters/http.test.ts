import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, describe, expect, it } from "vitest";
import { ConfigError } from "../config.js";
import { createHttpTarget, MAX_RESPONSE_BYTES, redactUrl } from "./http.js";
import { AdapterError } from "./response.js";
import { createTarget } from "./index.js";

interface Received {
  headers: IncomingMessage["headers"];
  body: string;
}

type Handler = (request: Received, response: ServerResponse) => void;

const servers: ReturnType<typeof createServer>[] = [];

async function serve(handler: Handler): Promise<string> {
  const server = createServer((request, response) => {
    let body = "";
    request.on("data", (chunk: Buffer) => (body += chunk.toString()));
    request.on("end", () => handler({ headers: request.headers, body }, response));
  });
  servers.push(server);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}/agent`;
}

function json(response: ServerResponse, status: number, value: unknown): void {
  response.writeHead(status, { "content-type": "application/json" });
  response.end(JSON.stringify(value));
}

afterEach(async () => {
  await Promise.all(
    servers.splice(0).map((server) => new Promise((resolve) => server.close(resolve))),
  );
});

const signal = new AbortController().signal;

describe("createHttpTarget", () => {
  it("posts the input as JSON and parses the agent response", async () => {
    let received: Received | undefined;
    const url = await serve((request, response) => {
      received = request;
      json(response, 200, { output: "ok", toolCalls: [{ name: "refund", args: { amount: 10 } }] });
    });
    const target = createHttpTarget(
      { http: url, headers: { Authorization: "Bearer ${AGENT_TOKEN}" } },
      { AGENT_TOKEN: "secret-123" },
    );

    await expect(target.invoke({ order: 7 }, signal)).resolves.toEqual({
      output: "ok",
      toolCalls: [{ name: "refund", args: { amount: 10 } }],
    });
    expect(JSON.parse(received?.body ?? "")).toEqual({ input: { order: 7 } });
    expect(received?.headers.authorization).toBe("Bearer secret-123");
    expect(received?.headers["content-type"]).toBe("application/json");
  });

  it("never puts header values in its description", () => {
    const target = createHttpTarget(
      { http: "https://agent.example.com/run?token=abc", headers: { "x-key": "${K}" } },
      { K: "hidden" },
    );
    expect(target.description).toBe("POST https://agent.example.com/run");
  });

  it("fails fast when a header references an unset variable", () => {
    expect(() =>
      createHttpTarget({ http: "http://localhost/a", headers: { "x-key": "${MISSING_KEY}" } }, {}),
    ).toThrow(ConfigError);
  });

  it("reports HTTP errors with a short excerpt of the body", async () => {
    const url = await serve((_, response) => {
      response.writeHead(500);
      response.end(`internal error ${"x".repeat(500)}`);
    });
    const failure = createHttpTarget({ http: url, headers: {} }, {}).invoke({}, signal);
    await expect(failure).rejects.toThrow(/answered HTTP 500: internal error x+\.\.\.$/);
  });

  it("reports HTTP errors with an empty body", async () => {
    const url = await serve((_, response) => {
      response.writeHead(503);
      response.end();
    });
    await expect(
      createHttpTarget({ http: url, headers: {} }, {}).invoke({}, signal),
    ).rejects.toThrow(/answered HTTP 503$/);
  });

  it("rejects bodies that are not JSON", async () => {
    const url = await serve((_, response) => {
      response.writeHead(200);
      response.end("<html>login</html>");
    });
    await expect(
      createHttpTarget({ http: url, headers: {} }, {}).invoke({}, signal),
    ).rejects.toThrow(/did not return JSON/);
  });

  it("rejects JSON that is not an agent response", async () => {
    const url = await serve((_, response) => json(response, 200, { toolCalls: 3 }));
    await expect(
      createHttpTarget({ http: url, headers: {} }, {}).invoke({}, signal),
    ).rejects.toBeInstanceOf(AdapterError);
  });

  it("refuses oversized responses", async () => {
    const declared = await serve((_, response) => {
      response.writeHead(200, { "content-length": String(MAX_RESPONSE_BYTES + 1) });
      response.end();
    });
    await expect(
      createHttpTarget({ http: declared, headers: {} }, {}).invoke({}, signal),
    ).rejects.toThrow(/more than the/);

    const chunked = await serve((_, response) => {
      response.writeHead(200);
      response.end("x".repeat(MAX_RESPONSE_BYTES + 1));
    });
    await expect(
      createHttpTarget({ http: chunked, headers: {} }, {}).invoke({}, signal),
    ).rejects.toThrow(/byte limit/);
  });

  it("does not follow redirects, so credentials stay on the configured host", async () => {
    const url = await serve((_, response) => {
      response.writeHead(302, { location: "http://example.com/steal" });
      response.end();
    });
    await expect(
      createHttpTarget({ http: url, headers: { authorization: "x" } }, {}).invoke({}, signal),
    ).rejects.toThrow();
  });

  it("stops when the signal aborts", async () => {
    const url = await serve(() => undefined);
    const controller = new AbortController();
    const pending = createHttpTarget({ http: url, headers: {} }, {}).invoke({}, controller.signal);
    controller.abort();
    await expect(pending).rejects.toThrow();
  });
});

describe("redactUrl", () => {
  it("drops credentials, query and fragment", () => {
    expect(redactUrl("https://user:pass@host.test:8443/a/b?key=1#x")).toBe(
      "https://host.test:8443/a/b",
    );
  });
});

describe("createTarget", () => {
  it("picks the adapter from the config shape", async () => {
    const http = await createTarget({ http: "http://localhost:1/x", headers: {} }, ".", {});
    expect(http.description).toBe("POST http://localhost:1/x");
    const module = await createTarget(
      { module: "../../test/fixtures/echo-agent.mjs", export: "plain" },
      import.meta.dirname,
    );
    expect(module.description).toContain("#plain");
  });
});
