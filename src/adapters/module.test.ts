import path from "node:path";
import { describe, expect, it } from "vitest";
import { ConfigError } from "../config.js";
import { createModuleTarget } from "./module.js";
import { AdapterError } from "./response.js";

const fixtures = path.resolve(import.meta.dirname, "../../test/fixtures");
const signal = new AbortController().signal;

describe("createModuleTarget", () => {
  it("calls the default export and keeps tool calls and usage", async () => {
    const target = await createModuleTarget(
      { module: "./echo-agent.mjs", export: "default" },
      fixtures,
    );
    expect(target.description).toBe("module ./echo-agent.mjs#default");
    await expect(target.invoke({ message: "hi" }, signal)).resolves.toEqual({
      output: "echo: hi",
      toolCalls: [{ name: "lookup", args: { q: "hi" } }],
      usage: { inputTokens: 3, outputTokens: 2, costUsd: 0.001 },
    });
  });

  it("accepts a bare string as the output", async () => {
    const target = await createModuleTarget(
      { module: "echo-agent.mjs", export: "plain" },
      fixtures,
    );
    await expect(target.invoke({ message: "x" }, signal)).resolves.toEqual({ output: "plain x" });
  });

  it("passes the abort signal to the agent", async () => {
    const target = await createModuleTarget(
      { module: "echo-agent.mjs", export: "waitForAbort" },
      fixtures,
    );
    const controller = new AbortController();
    const pending = target.invoke({}, controller.signal);
    controller.abort();
    await expect(pending).rejects.toThrow("aborted by signal");
  });

  it("rejects malformed responses", async () => {
    const target = await createModuleTarget(
      { module: "echo-agent.mjs", export: "broken" },
      fixtures,
    );
    await expect(target.invoke({}, signal)).rejects.toBeInstanceOf(AdapterError);
  });

  it.each([
    [{ module: "missing.mjs", export: "default" }, /cannot load module "missing.mjs"/],
    [{ module: "throws-on-import.mjs", export: "default" }, /boom at import/],
    [{ module: "echo-agent.mjs", export: "nope" }, /no export named "nope"/],
    [{ module: "echo-agent.mjs", export: "notAFunction" }, /is not a function/],
  ])("reports configuration problems for %o", async (config, message) => {
    const attempt = createModuleTarget(config, fixtures);
    await expect(attempt).rejects.toBeInstanceOf(ConfigError);
    await expect(createModuleTarget(config, fixtures)).rejects.toThrow(message);
  });
});
