import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Report } from "../report.js";
import { renderHtml } from "./html.js";
import { renderJson } from "./json.js";
import { renderMarkdown } from "./markdown.js";

export { renderConsole, shouldUseColor } from "./console.js";
export { escapeHtml, escapeMarkdown } from "./escape.js";
export { renderHtml } from "./html.js";
export { JSON_REPORT_VERSION, renderJson } from "./json.js";
export { COMMENT_MARKER, renderMarkdown } from "./markdown.js";

export interface WrittenReports {
  html: string;
  json: string;
  markdown: string;
}

export async function writeReports(dir: string, report: Report): Promise<WrittenReports> {
  await mkdir(dir, { recursive: true });
  const files: WrittenReports = {
    html: path.join(dir, "report.html"),
    json: path.join(dir, "report.json"),
    markdown: path.join(dir, "report.md"),
  };
  await Promise.all([
    writeFile(files.html, renderHtml(report), "utf8"),
    writeFile(files.json, renderJson(report), "utf8"),
    writeFile(files.markdown, renderMarkdown(report), "utf8"),
  ]);
  return files;
}
