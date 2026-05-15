import type { Metadata } from "next";

export const SEO_TITLE_MAX = 60;
export const SEO_DESCRIPTION_MAX = 160;

/** Single-line title for &lt;title&gt; and sharing; max 60 chars by default. */
export function truncateSeoTitle(text: string, max = SEO_TITLE_MAX): string {
  const t = text.replace(/\s+/g, " ").trim();
  if (!t) return "Dhaka English Lab";
  if (t.length <= max) return t;
  const slice = t.slice(0, max - 1);
  const lastSpace = slice.lastIndexOf(" ");
  const cut = lastSpace > max * 0.45 ? slice.slice(0, lastSpace) : slice;
  return `${cut.trimEnd()}…`;
}

/** Meta description; max 160 chars by default. */
export function truncateSeoDescription(text: string, max = SEO_DESCRIPTION_MAX): string {
  const t = text.replace(/\s+/g, " ").trim();
  if (!t) {
    return truncateSeoDescription(
      "Learn English and IELTS with clear lessons for speaking, writing, and exam practice in Dhaka and online."
    );
  }
  if (t.length <= max) return t;
  const slice = t.slice(0, max - 1);
  const lastSpace = slice.lastIndexOf(" ");
  const cut = lastSpace > max * 0.5 ? slice.slice(0, lastSpace) : slice;
  return `${cut.trimEnd()}…`;
}

export function pageMetadata(title: string, description: string, extra?: Metadata): Metadata {
  return {
    title: truncateSeoTitle(title),
    description: truncateSeoDescription(description),
    ...extra,
  };
}

export function adminPageMetadata(title: string, description: string, extra?: Metadata): Metadata {
  return pageMetadata(title, description, {
    robots: { index: false, follow: false },
    ...extra,
  });
}
