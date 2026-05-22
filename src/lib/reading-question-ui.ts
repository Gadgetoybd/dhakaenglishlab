import type { ReadingQuestionType } from "./reading-db-types";

/** Unwrap a JSON string column value if needed. */
function normalizeOptionsRoot(options: unknown): unknown {
  if (typeof options !== "string") return options;
  const t = options.trim();
  if (!t) return null;
  try {
    return JSON.parse(t) as unknown;
  } catch {
    return options;
  }
}

/**
 * Parse `options` json for MCQ:
 * - `string[]` / number[]
 * - `{ "choices": [...] }` or `{ "options": [...] }` (arrays)
 * - `{ "A": "…", "B": "…" }` (letter keys → option text, sorted by key)
 * - `[{ "text"|"label"|"value": "…" }, …]`
 */
export function getMcqChoices(options: unknown): string[] {
  return extractMcqChoicesFromParsed(normalizeOptionsRoot(options));
}

function extractMcqChoicesFromParsed(options: unknown): string[] {
  if (options == null) return [];

  if (typeof options === "string") {
    return [options];
  }

  if (Array.isArray(options)) {
    if (options.length === 0) return [];
    if (options.every((x) => typeof x === "string" || typeof x === "number")) {
      return options.map((x) => String(x));
    }
    const fromObjects: string[] = [];
    for (const item of options) {
      if (item != null && typeof item === "object" && !Array.isArray(item)) {
        const o = item as Record<string, unknown>;
        const t = o.text ?? o.label ?? o.value ?? o.title ?? o.option;
        if (t != null && typeof t !== "object" && typeof t !== "function") {
          fromObjects.push(String(t));
        }
      }
    }
    return fromObjects;
  }

  if (typeof options === "object") {
    const o = options as Record<string, unknown>;

    if ("choices" in o && Array.isArray(o.choices)) {
      return extractMcqChoicesFromParsed(o.choices);
    }
    if ("options" in o && Array.isArray(o.options)) {
      return extractMcqChoicesFromParsed(o.options);
    }

    const entries = Object.entries(o).filter(
      ([, v]) => typeof v === "string" || typeof v === "number"
    );
    if (entries.length > 0) {
      entries.sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }));
      return entries.map(([, v]) => String(v));
    }
  }

  return [];
}

/** Matching: `{ left: string[], right: string[] }` */
export function getMatchingSides(options: unknown): { left: string[]; right: string[] } {
  if (!options || typeof options !== "object") return { left: [], right: [] };
  const o = options as { left?: unknown; right?: unknown };
  const left = Array.isArray(o.left) ? o.left.map((x) => String(x)) : [];
  const right = Array.isArray(o.right) ? o.right.map((x) => String(x)) : [];
  return { left, right };
}

export function parseMatchingAnswer(raw: string): Record<string, string> {
  if (!raw.trim()) return {};
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      out[String(k)] = String(v);
    }
    return out;
  } catch {
    return {};
  }
}

export function stringifyMatchingAnswer(map: Record<string, string>) {
  return JSON.stringify(map);
}

/** Fill-in-the-gaps: `{ blanks: string[] }` (labels/prompts for each gap) */
export function getGapPrompts(options: unknown): string[] {
  if (!options || typeof options !== "object") return [];
  const o = options as { blanks?: unknown };
  return Array.isArray(o.blanks) ? o.blanks.map((x) => String(x)) : [];
}

/** Student answers: one string per blank. Correct answers may be string or string[] (multiple accepted). */
export type GapCorrectValue = string | string[];

export function parseGapAnswers(raw: string): Record<string, string> {
  const correct = parseGapCorrectAnswers(raw);
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(correct)) {
    out[k] = Array.isArray(v) ? v[0] ?? "" : String(v ?? "");
  }
  return out;
}

export function parseGapCorrectAnswers(raw: string): Record<string, GapCorrectValue> {
  if (!raw.trim()) return {};
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    const out: Record<string, GapCorrectValue> = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      if (Array.isArray(v)) {
        const alts = v.map((x) => String(x).trim()).filter(Boolean);
        out[String(k)] = alts.length <= 1 ? (alts[0] ?? "") : alts;
      } else {
        out[String(k)] = String(v ?? "");
      }
    }
    return out;
  } catch {
    return {};
  }
}

/** Admin input: comma or pipe separates accepted answers; `(deer) antlers` also supported. */
export function parseGapCorrectInput(raw: string): GapCorrectValue {
  const t = raw.trim();
  if (!t) return "";

  const paren = t.match(/^\(([^)]+)\)\s+(.+)$/);
  if (paren) {
    const a = paren[1].trim();
    const b = paren[2].trim();
    if (a && b) return [a, b];
  }

  const parts = t
    .split(/\s*[,|]\s*/)
    .map((x) => x.trim())
    .filter(Boolean);
  if (parts.length <= 1) return parts[0] ?? "";
  return parts;
}

export function getGapCorrectAlternatives(value: GapCorrectValue | undefined): string[] {
  if (value == null) return [];
  if (Array.isArray(value)) return value.map((x) => x.trim()).filter(Boolean);
  const parsed = parseGapCorrectInput(String(value));
  if (Array.isArray(parsed)) return parsed;
  const s = String(parsed).trim();
  return s ? [s] : [];
}

export function formatGapCorrectForAdmin(value: GapCorrectValue | undefined): string {
  const alts = getGapCorrectAlternatives(value);
  return alts.join(", ");
}

export function formatGapCorrectForReview(value: GapCorrectValue | undefined): string {
  const alts = getGapCorrectAlternatives(value);
  if (alts.length === 0) return "—";
  if (alts.length === 1) return alts[0];
  return alts.join(" or ");
}

export function stringifyGapAnswers(map: Record<string, string>) {
  return JSON.stringify(map);
}

export function stringifyGapCorrectAnswers(map: Record<string, GapCorrectValue>) {
  return JSON.stringify(map);
}

/**
 * Turn stored answer strings into readable text in review (not raw JSON for gaps / matching).
 */
export function formatAnswerForReviewDisplay(
  questionType: ReadingQuestionType,
  options: unknown,
  raw: string
): string {
  const t = raw.trim();
  if (!t) return "";

  if (questionType === "filling_the_gaps") {
    const prompts = getGapPrompts(options);
    const map = parseGapCorrectAnswers(t);
    const keys = Object.keys(map).sort((a, b) => Number(a) - Number(b) || a.localeCompare(b));
    if (keys.length === 0) return t;
    return keys
      .map((k) => {
        const idx = Number(k);
        const label =
          !Number.isNaN(idx) && prompts[idx]?.trim()
            ? prompts[idx]!.trim()
            : !Number.isNaN(idx)
              ? `Blank ${idx + 1}`
              : k;
        const val = formatGapCorrectForReview(map[k]);
        return `${label}: ${val}`;
      })
      .join(" · ");
  }

  if (questionType === "matching") {
    const { left, right } = getMatchingSides(options);
    const map = parseMatchingAnswer(t);
    const keys = Object.keys(map).sort((a, b) => Number(a) - Number(b) || a.localeCompare(b));
    if (keys.length === 0) return t;
    return keys
      .map((k) => {
        const idx = Number(k);
        const leftLabel =
          !Number.isNaN(idx) && left[idx]?.trim() ? left[idx]!.trim() : !Number.isNaN(idx) ? `Item ${idx + 1}` : k;
        const rawVal = (map[k] ?? "").trim();
        if (!rawVal) return `${leftLabel} → —`;
        const j = Number(rawVal);
        const rightText = Number.isFinite(j) && j >= 0 && j < right.length ? right[j] : rawVal;
        return `${leftLabel} → ${rightText || "—"}`;
      })
      .join(" · ");
  }

  return raw;
}
