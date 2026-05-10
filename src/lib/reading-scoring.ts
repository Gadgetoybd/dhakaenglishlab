import type { ReadingQuestionType } from "@/lib/reading-db-types";

function normalizeGapText(value: string) {
  return value.trim().replace(/\s+/g, " ").toLowerCase();
}

function normalizeTfng(value: string) {
  const upper = value.trim().toUpperCase();
  if (upper === "T") return "TRUE";
  if (upper === "F") return "FALSE";
  if (upper === "NG") return "NOT GIVEN";
  return upper;
}

function parseMatchingMap(raw: string): Record<string, string> | null {
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof v === "string") out[String(k)] = v;
      else if (typeof v === "number") out[String(k)] = String(v);
    }
    return out;
  } catch {
    return null;
  }
}

function matchingMapsEqual(a: Record<string, string>, b: Record<string, string>) {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const key of keys) {
    const left = normalizeGapText(a[key] ?? "");
    const right = normalizeGapText(b[key] ?? "");
    if (left !== right) return false;
  }
  return true;
}

export function gradeReadingQuestion(
  type: ReadingQuestionType,
  userRaw: string,
  correctRaw: string
): boolean {
  const user = userRaw ?? "";
  const correct = correctRaw ?? "";
  if (!user.trim() && !correct.trim()) return true;
  if (!user.trim()) return false;

  switch (type) {
    case "true_false_not_given":
      return normalizeTfng(user) === normalizeTfng(correct);
    case "mcq":
      return user.trim().toLowerCase() === correct.trim().toLowerCase();
    case "note_completion":
    case "short_answer":
      return normalizeGapText(user) === normalizeGapText(correct);
    case "filling_the_gaps": {
      const userMap = parseMatchingMap(user);
      const correctMap = parseMatchingMap(correct);
      if (!userMap || !correctMap) {
        return normalizeGapText(user) === normalizeGapText(correct);
      }
      return matchingMapsEqual(userMap, correctMap);
    }
    case "matching": {
      const userMap = parseMatchingMap(user);
      const correctMap = parseMatchingMap(correct);
      if (!userMap || !correctMap) {
        return normalizeGapText(user) === normalizeGapText(correct);
      }
      return matchingMapsEqual(userMap, correctMap);
    }
    default:
      return normalizeGapText(user) === normalizeGapText(correct);
  }
}
