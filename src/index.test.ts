import { describe, expect, it } from "vitest";
import * as api from "./index.js";

describe("public API", () => {
  it("exposes the building blocks for programmatic use", () => {
    for (const name of [
      "loadSuite",
      "createTarget",
      "createJudge",
      "runSuite",
      "readBaseline",
      "buildReport",
      "renderMarkdown",
      "judgeRegression",
      "wilsonInterval",
    ]) {
      expect(typeof (api as Record<string, unknown>)[name]).toBe("function");
    }
  });
});
