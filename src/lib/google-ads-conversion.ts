/** Fires a Google Ads conversion via gtag (requires {@link GoogleAdsTag} on the page). */
export function trackGoogleAdsConversion(sendTo: string): void {
  const target = sendTo.trim();
  if (!target || typeof window === "undefined") return;

  const gtag = (
    window as Window & { gtag?: (...args: unknown[]) => void }
  ).gtag;
  if (typeof gtag !== "function") return;

  gtag("event", "conversion", { send_to: target });
}

/** Build `AW-XXXX/label` from tag ID + conversion label. */
export function buildGoogleAdsConversionSendTo(
  tagId: string,
  conversionLabel: string
): string {
  const id = tagId.trim().toUpperCase();
  const label = conversionLabel.trim();
  if (!/^AW-\d+$/.test(id) || !/^[A-Za-z0-9_-]+$/.test(label)) {
    return "";
  }
  return `${id}/${label}`;
}
