/**
 * Unique labels, then drop "Reading Test" when "Reading" exists (same for Listening/Writing/Speaking).
 */
export function skillTracksForDisplay(items: string[]): string[] {
  const seen = new Set<string>();
  const unique = items
    .map((s) => String(s || "").trim())
    .filter((item) => {
      if (!item) return false;
      const key = item.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  const lower = new Set(unique.map((s) => s.toLowerCase()));
  return unique.filter((track) => {
    const key = track.toLowerCase();
    const m = key.match(/^(.+)\s+test$/);
    if (!m) return true;
    const base = m[1].trim();
    return !base || !lower.has(base);
  });
}
