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

function getTextOffsetInRoot(root: HTMLElement, targetNode: Node, targetOffset: number): number {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let offset = 0;
  let node = walker.nextNode();
  while (node) {
    if (node === targetNode) {
      return offset + targetOffset;
    }
    offset += node.textContent?.length ?? 0;
    node = walker.nextNode();
  }
  return offset;
}

export function getSelectionOffsets(
  container: HTMLElement
): { start: number; end: number; text: string } | null {
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0 || sel.isCollapsed) return null;
  const range = sel.getRangeAt(0);
  if (!container.contains(range.commonAncestorContainer)) return null;

  const start = getTextOffsetInRoot(container, range.startContainer, range.startOffset);
  const end = getTextOffsetInRoot(container, range.endContainer, range.endOffset);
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
