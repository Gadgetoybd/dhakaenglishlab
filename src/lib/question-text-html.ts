const ALLOWED_TAGS = new Set(["b", "strong", "i", "em", "u", "br", "p"]);

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function hasQuestionHtml(text: string): boolean {
  return /<(?:b|strong|i|em|u|br|p|div)\b/i.test(text);
}

/** Strip tags for short admin list previews. */
export function questionTextPlainPreview(text: string): string {
  return text
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<\/p>/gi, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function sanitizeQuestionTextHtml(dirty: string): string {
  let html = dirty.replace(/<script[\s\S]*?<\/script>/gi, "").replace(/<style[\s\S]*?<\/style>/gi, "");

  html = html.replace(/<\/?([a-z][a-z0-9]*)\b[^>]*>/gi, (match, tagName: string) => {
    const tag = tagName.toLowerCase();
    if (tag === "div") {
      return match.startsWith("</") ? "</p>" : "<p>";
    }
    if (!ALLOWED_TAGS.has(tag)) return "";
    if (tag === "br") return "<br>";
    return match.startsWith("</") ? `</${tag}>` : `<${tag}>`;
  });

  return html;
}

/** HTML shown inside the admin contentEditable field. */
export function questionTextToEditorHtml(text: string): string {
  const t = text ?? "";
  if (!t) return "";
  if (hasQuestionHtml(t)) return sanitizeQuestionTextHtml(t);
  return escapeHtml(t).replace(/\n/g, "<br>");
}

/** Normalized HTML saved from the rich text editor. */
export function normalizeQuestionEditorHtml(html: string): string {
  const cleaned = sanitizeQuestionTextHtml(html);
  return cleaned.replace(/<p>\s*<\/p>/gi, "").replace(/^(<br>)+|(<br>)+$/gi, "");
}

/** Safe HTML for mock test / reading UI and PDF export. */
export function questionTextToDisplayHtml(text: string): string {
  const t = text ?? "";
  if (!t) return "";
  if (hasQuestionHtml(t)) return sanitizeQuestionTextHtml(t);
  return escapeHtml(t).replace(/\n/g, "<br>");
}
