"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  buildPassageSegments,
  findNoteAtSelection,
  getSelectionOffsets,
  mergeHighlights,
  selectionHasHighlight,
  selectionHasNote,
  upsertNote,
  type PassageHighlight,
  type PassageHighlightColor,
  type PassageNote,
} from "@/lib/passage-highlights";

const NOTE_HIGHLIGHT_COLOR: PassageHighlightColor = "yellow";

type PassageAnnotationData = {
  highlights: PassageHighlight[];
  notes: PassageNote[];
};

type ToolbarState = {
  top: number;
  left: number;
  start: number;
  end: number;
  canRemove: boolean;
  hasNote: boolean;
};

type NoteEditorState = {
  top: number;
  left: number;
  start: number;
  end: number;
  noteId?: string;
  draft: string;
};

type Props = {
  passageId: string;
  text: string;
  enabled?: boolean;
  className?: string;
};

export function PassageHighlightableText({ passageId, text, enabled = true, className }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const noteInputRef = useRef<HTMLTextAreaElement>(null);
  /** Keeps highlights/notes per passage until full page reload. */
  const passageStoreRef = useRef<Map<string, PassageAnnotationData>>(new Map());
  const activePassageIdRef = useRef(passageId);

  const [highlights, setHighlights] = useState<PassageHighlight[]>([]);
  const [notes, setNotes] = useState<PassageNote[]>([]);
  const [toolbar, setToolbar] = useState<ToolbarState | null>(null);
  const [noteEditor, setNoteEditor] = useState<NoteEditorState | null>(null);
  const currentAnnotationsRef = useRef<PassageAnnotationData>({ highlights: [], notes: [] });
  currentAnnotationsRef.current = { highlights, notes };

  const persistPassage = useCallback((id: string, data: PassageAnnotationData) => {
    passageStoreRef.current.set(id, {
      highlights: [...data.highlights],
      notes: [...data.notes],
    });
  }, []);

  useEffect(() => {
    if (activePassageIdRef.current === passageId) return;
    persistPassage(activePassageIdRef.current, currentAnnotationsRef.current);
    const stored = passageStoreRef.current.get(passageId);
    setHighlights(stored?.highlights ?? []);
    setNotes(stored?.notes ?? []);
    activePassageIdRef.current = passageId;
    setToolbar(null);
    setNoteEditor(null);
  }, [passageId, persistPassage]);

  useEffect(() => {
    persistPassage(passageId, currentAnnotationsRef.current);
  }, [passageId, highlights, notes, persistPassage]);

  const segments = useMemo(
    () => buildPassageSegments(text, highlights, notes),
    [text, highlights, notes]
  );

  const showToolbarForSelection = useCallback(() => {
    const el = containerRef.current;
    if (!el || !enabled) return;
    const offsets = getSelectionOffsets(el);
    if (!offsets) {
      setToolbar(null);
      return;
    }
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return;
    const rect = sel.getRangeAt(0).getBoundingClientRect();
    setNoteEditor(null);
    setToolbar({
      top: Math.max(8, rect.top - 56),
      left: rect.left + rect.width / 2,
      start: offsets.start,
      end: offsets.end,
      canRemove:
        selectionHasHighlight(highlights, offsets.start, offsets.end) ||
        selectionHasNote(notes, offsets.start, offsets.end),
      hasNote: selectionHasNote(notes, offsets.start, offsets.end),
    });
  }, [enabled, highlights, notes]);

  const applyHighlight = (color: PassageHighlightColor) => {
    if (!toolbar) return;
    setHighlights((prev) =>
      mergeHighlights(prev, {
        start: toolbar.start,
        end: toolbar.end,
        color,
      })
    );
    setToolbar(null);
    window.getSelection()?.removeAllRanges();
  };

  const openNoteEditor = () => {
    if (!toolbar) return;
    const existing = findNoteAtSelection(notes, toolbar.start, toolbar.end);
    setNoteEditor({
      top: Math.min(window.innerHeight - 220, toolbar.top + 48),
      left: Math.min(window.innerWidth - 280, Math.max(140, toolbar.left)),
      start: toolbar.start,
      end: toolbar.end,
      noteId: existing?.id,
      draft: existing?.note ?? "",
    });
    setToolbar(null);
    window.setTimeout(() => noteInputRef.current?.focus(), 50);
  };

  const saveNote = () => {
    if (!noteEditor) return;
    const trimmed = noteEditor.draft.trim();
    if (!trimmed) {
      setNotes((prev) =>
        prev.filter((n) => !(n.start < noteEditor.end && n.end > noteEditor.start))
      );
      setNoteEditor(null);
      window.getSelection()?.removeAllRanges();
      return;
    }
    setNotes((prev) =>
      upsertNote(prev, {
        id: noteEditor.noteId,
        start: noteEditor.start,
        end: noteEditor.end,
        note: trimmed,
      })
    );
    setHighlights((prev) =>
      mergeHighlights(prev, {
        start: noteEditor.start,
        end: noteEditor.end,
        color: NOTE_HIGHLIGHT_COLOR,
      })
    );
    setNoteEditor(null);
    window.getSelection()?.removeAllRanges();
  };

  const deleteNote = () => {
    if (!noteEditor) return;
    setNotes((prev) =>
      prev.filter((n) => !(n.start < noteEditor.end && n.end > noteEditor.start))
    );
    setHighlights((prev) =>
      prev.filter((h) => !(h.start < noteEditor.end && h.end > noteEditor.start))
    );
    setNoteEditor(null);
  };

  const clearAtSelection = () => {
    if (!toolbar || !toolbar.canRemove) return;
    setHighlights((prev) => prev.filter((h) => !(h.start < toolbar.end && h.end > toolbar.start)));
    setNotes((prev) => prev.filter((n) => !(n.start < toolbar.end && n.end > toolbar.start)));
    setToolbar(null);
    window.getSelection()?.removeAllRanges();
  };

  const onPointerUp = useCallback(() => {
    if (!enabled) return;
    window.setTimeout(() => showToolbarForSelection(), 0);
  }, [enabled, showToolbarForSelection]);

  useEffect(() => {
    if (!enabled) return;
    let raf = 0;
    const onSelectionChange = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const el = containerRef.current;
        const sel = window.getSelection();
        if (!el || !sel || sel.isCollapsed || sel.rangeCount === 0) return;
        const anchor = sel.anchorNode;
        const focus = sel.focusNode;
        if (!anchor || !focus) return;
        if (!el.contains(anchor) || !el.contains(focus)) return;
        showToolbarForSelection();
      });
    };
    document.addEventListener("selectionchange", onSelectionChange);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("selectionchange", onSelectionChange);
    };
  }, [enabled, showToolbarForSelection]);

  useEffect(() => {
    if (!enabled) return;
    const onDocMouseDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if ((target as Element).closest?.("[data-passage-annotate-ui]")) return;
      if (containerRef.current?.contains(target)) return;
      setToolbar(null);
      setNoteEditor(null);
    };
    document.addEventListener("mousedown", onDocMouseDown);
    return () => document.removeEventListener("mousedown", onDocMouseDown);
  }, [enabled]);

  if (!text.trim()) {
    return <div className={className}>—</div>;
  }

  return (
    <>
      <div
        ref={containerRef}
        className={`mock-passage-highlight-root whitespace-pre-wrap select-text ${className ?? ""}`}
        onMouseDown={() => {
          if (!enabled) return;
          window.setTimeout(() => {
            const sel = window.getSelection();
            if (!sel?.isCollapsed) return;
            setToolbar(null);
            setNoteEditor(null);
          }, 0);
        }}
        onMouseUp={onPointerUp}
        onTouchEnd={onPointerUp}
      >
        {segments.map((seg) => {
          const hasNote = Boolean(seg.note);
          const inner = (
            <>
              {seg.text}
              {hasNote ? (
                <span className="mock-passage-note-marker" title="Has note" aria-hidden>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
                    <path
                      d="M14 2H6a2 2 0 0 0-2 2v16l4-2 4 2 4-2 4 2V8l-6-6z"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinejoin="round"
                    />
                    <path d="M14 2v6h6" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
                  </svg>
                </span>
              ) : null}
            </>
          );

          if (seg.color) {
            return (
              <mark
                key={seg.key}
                className={`mock-passage-hl mock-passage-hl--${seg.color}${hasNote ? " mock-passage-hl--has-note" : ""}`}
                title={seg.note}
              >
                {inner}
              </mark>
            );
          }
          if (hasNote) {
            return (
              <span key={seg.key} className="mock-passage-note-text" title={seg.note}>
                {inner}
              </span>
            );
          }
          return <span key={seg.key}>{seg.text}</span>;
        })}
      </div>

      {toolbar && enabled ? (
        <div
          data-passage-annotate-ui
          data-passage-highlight-toolbar
          className="mock-passage-highlight-toolbar"
          style={{
            position: "fixed",
            top: toolbar.top,
            left: toolbar.left,
            transform: "translateX(-50%)",
            zIndex: 200,
          }}
          role="toolbar"
          aria-label="Text annotation options"
          onMouseDown={(e) => e.preventDefault()}
        >
          <span className="mock-passage-highlight-toolbar-label">Highlight</span>
          <button
            type="button"
            className="mock-passage-highlight-btn"
            title="Yellow highlight"
            onClick={() => applyHighlight("yellow")}
          >
            <span className="mock-passage-highlight-swatch mock-passage-highlight-swatch--yellow" aria-hidden />
          </button>
          <button
            type="button"
            className="mock-passage-highlight-btn"
            title="Green highlight"
            onClick={() => applyHighlight("green")}
          >
            <span className="mock-passage-highlight-swatch mock-passage-highlight-swatch--green" aria-hidden />
          </button>
          <button
            type="button"
            className="mock-passage-highlight-btn"
            title="Pink highlight"
            onClick={() => applyHighlight("pink")}
          >
            <span className="mock-passage-highlight-swatch mock-passage-highlight-swatch--pink" aria-hidden />
          </button>

          <span className="mock-passage-highlight-toolbar-divider" aria-hidden />

          <button
            type="button"
            className="mock-passage-highlight-action mock-passage-highlight-action--note"
            title={toolbar.hasNote ? "Edit note" : "Add note"}
            onClick={openNoteEditor}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
              <path
                d="M14 2H6a2 2 0 0 0-2 2v16l4-2 4 2 4-2 4 2V8l-6-6z"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
              <path d="M14 2v6h6" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
            </svg>
            Note
          </button>

          <button
            type="button"
            className={`mock-passage-highlight-action mock-passage-highlight-action--remove${
              toolbar.canRemove ? "" : " mock-passage-highlight-action--disabled"
            }`}
            title={toolbar.canRemove ? "Remove highlight and note" : "Nothing to remove"}
            disabled={!toolbar.canRemove}
            onClick={clearAtSelection}
          >
            Remove
          </button>
        </div>
      ) : null}

      {noteEditor && enabled ? (
        <div
          data-passage-annotate-ui
          data-passage-note-editor
          className="mock-passage-note-editor"
          style={{
            position: "fixed",
            top: noteEditor.top,
            left: noteEditor.left,
            transform: "translateX(-50%)",
            zIndex: 210,
          }}
          role="dialog"
          aria-label="Passage note"
          onMouseDown={(e) => e.preventDefault()}
        >
          <p className="mock-passage-note-editor-label">Note</p>
          <textarea
            ref={noteInputRef}
            className="mock-passage-note-editor-input"
            rows={4}
            placeholder="Write your note here…"
            value={noteEditor.draft}
            onChange={(e) => setNoteEditor((prev) => (prev ? { ...prev, draft: e.target.value } : prev))}
          />
          <div className="mock-passage-note-editor-actions">
            <button type="button" className="mock-passage-note-editor-btn mock-passage-note-editor-btn--primary" onClick={saveNote}>
              Save
            </button>
            {noteEditor.noteId ? (
              <button type="button" className="mock-passage-note-editor-btn" onClick={deleteNote}>
                Delete
              </button>
            ) : null}
            <button
              type="button"
              className="mock-passage-note-editor-btn"
              onClick={() => setNoteEditor(null)}
            >
              Cancel
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
}
