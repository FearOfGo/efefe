/**
 * Strict plain-text sanitization against XSS.
 * Strips ASCII control chars (except \n and \t), HTML tags, and javascript: URIs.
 */
export function sanitizePlainText(input: string, maxLength: number): string {
  if (!input) return "";

  const cleaned = input
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/<[^>]*>/g, "")
    .replace(/javascript\s*:/gi, "")
    .replace(/data\s*:[^,\s]*/gi, "")
    .trim();

  return cleaned.slice(0, maxLength);
}

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

export function sanitizeHexColor(value: unknown, fallback: string): string {
  if (typeof value === "string" && HEX_COLOR_RE.test(value.trim())) {
    return value.trim().toLowerCase();
  }
  return fallback;
}
