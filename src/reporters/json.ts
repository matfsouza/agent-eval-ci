import type { Report } from "../report.js";

export const JSON_REPORT_VERSION = 1;

export function renderJson(report: Report): string {
  return `${JSON.stringify({ reportVersion: JSON_REPORT_VERSION, ...report }, null, 2)}\n`;
}
