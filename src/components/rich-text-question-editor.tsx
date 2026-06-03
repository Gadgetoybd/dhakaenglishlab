"use client";

import { useCallback, useEffect, useRef } from "react";
import { normalizeQuestionEditorHtml, questionTextToEditorHtml } from "@/lib/question-text-html";

type Props = {
  value: string;
  onChange: (value: string) => void;
  minHeight?: string;
};

function runFormat(command: "bold" | "italic" | "underline") {
  document.execCommand(command, false);
}

export function RichTextQuestionEditor({ value, onChange, minHeight = "84px" }: Props) {
  const editorRef = useRef<HTMLDivElement>(null);
  const lastEmitted = useRef(value);

  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    if (document.activeElement === el && value === lastEmitted.current) return;
    const html = questionTextToEditorHtml(value);
    if (el.innerHTML !== html) {
      el.innerHTML = html;
    }
    lastEmitted.current = value;
  }, [value]);

  const emitChange = useCallback(() => {
    const el = editorRef.current;
    if (!el) return;
    const normalized = normalizeQuestionEditorHtml(el.innerHTML);
    lastEmitted.current = normalized;
    onChange(normalized);
  }, [onChange]);

  const onFormat =
    (command: "bold" | "italic" | "underline") => (e: React.MouseEvent<HTMLButtonElement>) => {
      e.preventDefault();
      editorRef.current?.focus();
      runFormat(command);
      emitChange();
    };

  return (
    <div className="mt-1 overflow-hidden rounded-lg border border-[#d8e2f5] bg-white">
      <div
        className="flex flex-wrap items-center gap-1 border-b border-[#e8ecf3] bg-[#f7f9ff] px-2 py-1.5"
        role="toolbar"
        aria-label="Text formatting"
      >
        <button
          type="button"
          className="grid h-7 min-w-7 place-items-center rounded-md border border-[#d8e2f5] bg-white px-2 text-xs font-bold text-[#334164] hover:bg-[#eef3ff]"
          title="Bold"
          aria-label="Bold"
          onMouseDown={onFormat("bold")}
        >
          <strong>B</strong>
        </button>
        <button
          type="button"
          className="grid h-7 min-w-7 place-items-center rounded-md border border-[#d8e2f5] bg-white px-2 text-xs italic text-[#334164] hover:bg-[#eef3ff]"
          title="Italic"
          aria-label="Italic"
          onMouseDown={onFormat("italic")}
        >
          <em>I</em>
        </button>
        <button
          type="button"
          className="grid h-7 min-w-7 place-items-center rounded-md border border-[#d8e2f5] bg-white px-2 text-xs font-semibold text-[#334164] underline hover:bg-[#eef3ff]"
          title="Underline"
          aria-label="Underline"
          onMouseDown={onFormat("underline")}
        >
          U
        </button>
        <span className="ml-1 text-[10px] text-[#8a97b5]">Select text, then B / I / U</span>
      </div>
      <div
        ref={editorRef}
        className="rich-text-question-area px-2.5 py-2 text-sm leading-relaxed text-[#1a2440] outline-none"
        style={{ minHeight }}
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-multiline
        onInput={emitChange}
        onBlur={emitChange}
      />
    </div>
  );
}
