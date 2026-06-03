/** Admin-uploaded explanation PDFs are stored under /public/reading-tests/. */
export function isAllowedExplanationPdfUrl(url: string): boolean {
  const t = url.trim();
  if (!t) return true;
  if (!t.startsWith("/reading-tests/")) return false;
  if (t.includes("..") || !t.toLowerCase().endsWith(".pdf")) return false;
  return /^\/reading-tests\/[a-zA-Z0-9._-]+\.pdf$/.test(t);
}

export function normalizeExplanationPdfUrl(url: string | null | undefined): string {
  const t = (url ?? "").trim();
  if (!t) return "";
  return isAllowedExplanationPdfUrl(t) ? t : "";
}
