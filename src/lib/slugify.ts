/** URL-friendly slug from a reading / mock test title. */
export function slugifyReadingTestTitle(title: string): string {
  const base = title
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
  return base || "test";
}

/** Pick a slug unique among `existingSlugs` (case-insensitive). */
export function uniqueSlugFromTitle(
  title: string,
  existingSlugs: Iterable<string>,
  excludeSlug?: string | null
): string {
  const base = slugifyReadingTestTitle(title);
  const taken = new Set(
    [...existingSlugs]
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
  );
  const exclude = excludeSlug?.trim().toLowerCase();
  if (exclude) taken.delete(exclude);
  if (!taken.has(base)) return base;
  for (let i = 2; i < 1000; i++) {
    const candidate = `${base}-${i}`;
    if (!taken.has(candidate)) return candidate;
  }
  return `${base}-${Date.now().toString(36)}`;
}
