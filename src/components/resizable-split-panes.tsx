"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type Props = {
  left: React.ReactNode;
  right: React.ReactNode;
  className?: string;
  defaultLeftPercent?: number;
  minLeftPercent?: number;
  maxLeftPercent?: number;
  /** Persist split ratio for this session (clears on tab close). */
  storageKey?: string;
};

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function readStoredPercent(storageKey: string | undefined, fallback: number) {
  if (!storageKey || typeof window === "undefined") return fallback;
  try {
    const raw = sessionStorage.getItem(storageKey);
    if (!raw) return fallback;
    const n = Number(raw);
    return Number.isFinite(n) ? n : fallback;
  } catch {
    return fallback;
  }
}

export function ResizableSplitPanes({
  left,
  right,
  className,
  defaultLeftPercent = 55,
  minLeftPercent = 28,
  maxLeftPercent = 78,
  storageKey,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [leftPercent, setLeftPercent] = useState(() =>
    readStoredPercent(storageKey, defaultLeftPercent)
  );
  const [dragging, setDragging] = useState(false);

  const updateFromClientX = useCallback(
    (clientX: number) => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0) return;
      const pct = (clientX - rect.left) / rect.width;
      const next = clamp(pct * 100, minLeftPercent, maxLeftPercent);
      setLeftPercent(next);
      if (storageKey) {
        try {
          sessionStorage.setItem(storageKey, String(next));
        } catch {
          /* ignore */
        }
      }
    },
    [minLeftPercent, maxLeftPercent, storageKey]
  );

  const onHandlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    updateFromClientX(e.clientX);
  };

  useEffect(() => {
    if (!dragging) return;
    const onMove = (e: PointerEvent) => updateFromClientX(e.clientX);
    const onUp = () => setDragging(false);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    document.body.classList.add("mock-test-resize-dragging");
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      document.body.classList.remove("mock-test-resize-dragging");
    };
  }, [dragging, updateFromClientX]);

  return (
    <div
      ref={containerRef}
      className={`mock-test-resizable-split${dragging ? " mock-test-resizable-split--dragging" : ""}${className ? ` ${className}` : ""}`}
    >
      <div className="mock-test-resizable-split__left" style={{ width: `${leftPercent}%` }}>
        {left}
      </div>

      <div
        className="mock-test-resizable-split__handle"
        role="separator"
        aria-orientation="vertical"
        aria-label="Resize passage and questions panels"
        aria-valuemin={minLeftPercent}
        aria-valuemax={maxLeftPercent}
        aria-valuenow={Math.round(leftPercent)}
        onPointerDown={onHandlePointerDown}
      >
        <span className="mock-test-resizable-split__grip" aria-hidden>
          <svg className="mock-test-resizable-split__grip-icon" viewBox="0 0 16 8" aria-hidden>
            <path
              fill="currentColor"
              d="M0 4 2.8 1v2h10.4V1L16 4l-2.8 3v-2H2.8v2L0 4z"
            />
          </svg>
        </span>
      </div>

      <div className="mock-test-resizable-split__right">{right}</div>
    </div>
  );
}
