import { describe, expect, it } from "vitest";
import { ConfigError } from "./config.js";
import { interpolateEnv, requireEnv } from "./env.js";

describe("interpolateEnv", () => {
  it("replaces every placeholder", () => {
    expect(interpolateEnv("${A}-${B_2}-${A}", { A: "x", B_2: "y" }, "header")).toBe("x-y-x");
  });

  it("leaves text without placeholders alone", () => {
    expect(interpolateEnv("Bearer $TOKEN {X}", {}, "header")).toBe("Bearer $TOKEN {X}");
  });

  it.each([{}, { TOKEN: "" }])("rejects unset or empty variables (%o)", (env) => {
    expect(() => interpolateEnv("Bearer ${TOKEN}", env, 'header "auth"')).toThrow(
      'header "auth" uses ${TOKEN} but that environment variable is not set',
    );
  });

  it("does not expand values recursively", () => {
    expect(interpolateEnv("${A}", { A: "${B}", B: "leak" }, "header")).toBe("${B}");
  });
});

describe("requireEnv", () => {
  it("returns the value or names the missing variable", () => {
    expect(requireEnv({ KEY: "k" }, "KEY", "the judge")).toBe("k");
    expect(() => requireEnv({}, "KEY", "the judge")).toThrow(ConfigError);
    expect(() => requireEnv({ KEY: "" }, "KEY", "the judge")).toThrow(
      "the judge needs the KEY environment variable",
    );
  });
});
