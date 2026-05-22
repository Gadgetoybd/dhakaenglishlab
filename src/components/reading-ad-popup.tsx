"use client";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";

const WHATSAPP_LINK = "https://chat.whatsapp.com/JmVEzb8ygkF0ZYUit3tWUS?mode=gi_t";
const DEFAULT_DELAY_MS = 5000;
const DISMISS_STORAGE_KEY = "del_reading_ad_dismissed_at";
const DISMISS_COOLDOWN_MS = 12 * 60 * 60 * 1000;

type Props = {
  /** Delay before showing the popup (ms). Same as /reading: 5 seconds. */
  delayMs?: number;
};

function isDismissedWithinCooldown(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const raw = localStorage.getItem(DISMISS_STORAGE_KEY);
    if (!raw) return false;
    const dismissedAt = Number(raw);
    if (!Number.isFinite(dismissedAt)) return false;
    return Date.now() - dismissedAt < DISMISS_COOLDOWN_MS;
  } catch {
    return false;
  }
}

function recordDismissed(): void {
  try {
    localStorage.setItem(DISMISS_STORAGE_KEY, String(Date.now()));
  } catch {
    /* ignore quota / private mode */
  }
}

export function ReadingAdPopup({ delayMs = DEFAULT_DELAY_MS }: Props) {
  const [open, setOpen] = useState(false);

  const closePopup = useCallback(() => {
    recordDismissed();
    setOpen(false);
  }, []);

  useEffect(() => {
    if (isDismissedWithinCooldown()) return;
    const timer = window.setTimeout(() => {
      if (!isDismissedWithinCooldown()) setOpen(true);
    }, delayMs);
    return () => window.clearTimeout(timer);
  }, [delayMs]);

  if (!open) return null;

  return (
    <div className="reading-ad-popup-overlay" role="dialog" aria-modal="true" aria-label="Reading class ad">
      <div className="reading-ad-popup-card">
        <button
          type="button"
          className="reading-ad-popup-close"
          aria-label="Close ad popup"
          onClick={closePopup}
        >
          ×
        </button>
        <a href={WHATSAPP_LINK} target="_blank" rel="noopener noreferrer">
          <Image
            src="/ads/reading-free-class-ad.png"
            alt="Free reading class advertisement"
            width={736}
            height={996}
            className="reading-ad-popup-image"
          />
        </a>
      </div>
    </div>
  );
}
