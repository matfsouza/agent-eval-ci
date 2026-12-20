const HTML_ENTITIES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

export function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (char) => HTML_ENTITIES[char] ?? char);
}

/**
 * Makes untrusted text inert inside a GitHub comment table cell: no HTML, no
 * links or formatting, no cell breaks and no @mentions that would ping people.
 */
export function escapeMarkdown(text: string): string {
  return escapeHtml(text)
    .replace(/\r?\n/g, " ")
    .replace(/[\\`*_[\]|~#]/g, (char) => `\\${char}`)
    .replace(/@/g, "@\u200b");
}
