export type PassageHighlightColor = "yellow" | "green" | "pink";

export type PassageHighlight = {
  id: string;
  start: number;
  end: number;
  color: PassageHighlightColor;
};

export type PassageNote = {
  id: string;
  start: number;
  end: number;
  note: string;
};

/** Character offset from the start of `root` to (`node`, `offset`) — works across spans/mark tags. */
function getOffsetFromRangeStart(root: HTMLElement, node: Node, offset: number): number {
  const probe = document.createRange();
  probe.selectNodeContents(root);
  try {
    probe.setEnd(node, offset);
  } catch {
    return -1;
  }
  return probe.toString().length;
}

export function getSelectionOffsets(
  container: HTMLElement
): { start: number; end: number; text: string } | null {
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0 || sel.isCollapsed) return null;
  const range = sel.getRangeAt(0);
  if (!container.contains(range.commonAncestorContainer)) return null;

  const rawStart = getOffsetFromRangeStart(container, range.startContainer, range.startOffset);
  const rawEnd = getOffsetFromRangeStart(container, range.endContainer, range.endOffset);
  if (rawStart < 0 || rawEnd < 0) return null;

  const start = Math.min(rawStart, rawEnd);
  const end = Math.max(rawStart, rawEnd);
  if (end <= start) return null;

  const text = container.textContent?.slice(start, end) ?? "";
  if (!text.trim()) return null;
  return { start, end, text };
}

export function selectionHasHighlight(
  highlights: PassageHighlight[],
  start: number,
  end: number
): boolean {
  return highlights.some((h) => h.start < end && h.end > start);
}

export function selectionHasNote(notes: PassageNote[], start: number, end: number): boolean {
  return notes.some((n) => n.start < end && n.end > start);
}

export function findNoteAtSelection(
  notes: PassageNote[],
  start: number,
  end: number
): PassageNote | null {
  return notes.find((n) => n.start < end && n.end > start) ?? null;
}

export function mergeHighlights(
  existing: PassageHighlight[],
  next: Omit<PassageHighlight, "id">
): PassageHighlight[] {
  const filtered = existing.filter((h) => !(h.start < next.end && h.end > next.start));
  return [...filtered, { ...next, id: crypto.randomUUID() }].sort((a, b) => a.start - b.start);
}

export function upsertNote(
  existing: PassageNote[],
  next: { start: number; end: number; note: string; id?: string }
): PassageNote[] {
  const trimmed = next.note.trim();
  const withoutOverlap = existing.filter((n) => !(n.start < next.end && n.end > next.start));
  if (!trimmed) return withoutOverlap;
  const id = next.id ?? crypto.randomUUID();
  return [...withoutOverlap, { id, start: next.start, end: next.end, note: trimmed }].sort(
    (a, b) => a.start - b.start
  );
}

export type PassageSegment = {
  key: string;
  text: string;
  color?: PassageHighlightColor;
  note?: string;
  noteId?: string;
};

export function buildPassageSegments(
  text: string,
  highlights: PassageHighlight[],
  notes: PassageNote[]
): PassageSegment[] {
  const points = new Set<number>([0, text.length]);
  for (const h of highlights) {
    if (h.start >= 0 && h.end <= text.length) {
      points.add(h.start);
      points.add(h.end);
    }
  }
  for (const n of notes) {
    if (n.start >= 0 && n.end <= text.length) {
      points.add(n.start);
      points.add(n.end);
    }
  }
  const sorted = [...points].sort((a, b) => a - b);
  const segments: PassageSegment[] = [];

  for (let i = 0; i < sorted.length - 1; i++) {
    const start = sorted[i];
    const end = sorted[i + 1];
    if (end <= start) continue;
    const mid = start + (end - start) / 2;
    const hl = highlights.find((h) => h.start <= mid && h.end > mid);
    const nt = notes.find((n) => n.start <= mid && n.end > mid);
    segments.push({
      key: `${start}-${end}-${hl?.id ?? ""}-${nt?.id ?? ""}`,
      text: text.slice(start, end),
      color: hl?.color,
      note: nt?.note,
      noteId: nt?.id,
    });
  }

  if (segments.length === 0 && text.length > 0) {
    segments.push({ key: "t-0", text });
  }
  return segments;
}
