import type {
  ReadingPassagePublic,
  ReadingQuestionPublic,
  ReadingReviewItem,
} from "@/lib/reading-db-types";
import {
  formatAnswerForReviewDisplay,
  getGapPrompts,
  getMatchingSides,
  getMcqChoices,
  parseGapAnswers,
  parseMatchingAnswer,
} from "@/lib/reading-question-ui";
import { questionTextToDisplayHtml } from "@/lib/question-text-html";

export type MockTestExportBranding = {
  siteName: string;
  logoUrl: string;
  websiteUrl?: string;
};

type LogoDisplaySize = { width: number; height: number };

export type MockTestExportInput = {
  title: string;
  passages: ReadingPassagePublic[];
  questions: ReadingQuestionPublic[];
  answers: Record<string, string>;
  reviewItems?: ReadingReviewItem[] | null;
  branding: MockTestExportBranding;
};

const FALLBACK_LOGO_SIZE = { width: 813, height: 449 };

function scaleLogoToHeight(naturalWidth: number, naturalHeight: number, targetHeight: number): LogoDisplaySize {
  const safeW = naturalWidth > 0 ? naturalWidth : FALLBACK_LOGO_SIZE.width;
  const safeH = naturalHeight > 0 ? naturalHeight : FALLBACK_LOGO_SIZE.height;
  const width = Math.max(1, Math.round((safeW / safeH) * targetHeight));
  return { width, height: targetHeight };
}

async function loadImageNaturalSize(url: string): Promise<{ width: number; height: number }> {
  if (typeof window === "undefined") return FALLBACK_LOGO_SIZE;
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      resolve({
        width: img.naturalWidth > 0 ? img.naturalWidth : FALLBACK_LOGO_SIZE.width,
        height: img.naturalHeight > 0 ? img.naturalHeight : FALLBACK_LOGO_SIZE.height,
      });
    };
    img.onerror = () => resolve(FALLBACK_LOGO_SIZE);
    img.src = url;
  });
}

async function waitForDocumentImages(doc: Document) {
  const imgs = Array.from(doc.images);
  await Promise.all(
    imgs.map(
      (img) =>
        new Promise<void>((resolve) => {
          if (img.complete && img.naturalWidth > 0) {
            resolve();
            return;
          }
          img.onload = () => resolve();
          img.onerror = () => resolve();
        })
    )
  );
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function sanitizeFilename(title: string): string {
  const base = title
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return base || "mock-test";
}

function sortPassages(passages: ReadingPassagePublic[]) {
  return [...passages].sort((a, b) => a.order_no - b.order_no || a.title.localeCompare(b.title));
}

function sortQuestions(questions: ReadingQuestionPublic[]) {
  return [...questions].sort((a, b) => a.order_no - b.order_no || a.question_no - b.question_no);
}

function partLabel(index: number) {
  return `Part ${index + 1}`;
}

function renderMcqExport(q: ReadingQuestionPublic, answer: string) {
  const choices = getMcqChoices(q.options);
  if (choices.length === 0) return "<p><em>No options configured.</em></p>";
  const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const items = choices
    .map((opt, i) => {
      const letter = letters[i] ?? String(i + 1);
      const selected = answer.trim() === opt.trim();
      return `<li class="${selected ? "selected" : ""}"><strong>${letter}.</strong> ${escapeHtml(opt)}${
        selected ? " <span class=\"your-answer\">(your answer)</span>" : ""
      }</li>`;
    })
    .join("");
  return `<ul class="options">${items}</ul>`;
}

function renderTrueFalseExport(answer: string) {
  const opts = ["True", "False", "Not Given"];
  const items = opts
    .map((opt) => {
      const selected = answer.trim().toLowerCase() === opt.toLowerCase();
      return `<li class="${selected ? "selected" : ""}">${escapeHtml(opt)}${
        selected ? " <span class=\"your-answer\">(your answer)</span>" : ""
      }</li>`;
    })
    .join("");
  return `<ul class="options tfng">${items}</ul>`;
}

function renderGapsExport(q: ReadingQuestionPublic, answer: string) {
  const prompts = getGapPrompts(q.options);
  const map = parseGapAnswers(answer);
  if (prompts.length === 0 && !answer.trim()) {
    return "<p><em>No gaps configured.</em></p>";
  }
  const rows = prompts.map((prompt, i) => {
    const val = (map[String(i)] ?? map[i] ?? "").trim();
    return `<li><span class="gap-label">${escapeHtml(prompt || `Blank ${i + 1}`)}</span>: <span class="gap-answer">${
      val ? escapeHtml(val) : "—"
    }</span></li>`;
  });
  return `<ul class="gaps">${rows.join("")}</ul>`;
}

function renderMatchingExport(q: ReadingQuestionPublic, answer: string) {
  const { left, right } = getMatchingSides(q.options);
  const map = parseMatchingAnswer(answer);
  if (left.length === 0) return "<p><em>No matching items configured.</em></p>";
  const rows = left.map((item, i) => {
    const raw = (map[String(i)] ?? "").trim();
    let chosen = "—";
    if (raw) {
      const j = Number(raw);
      chosen = Number.isFinite(j) && j >= 0 && j < right.length ? right[j] : raw;
    }
    return `<tr><td>${escapeHtml(item)}</td><td>${escapeHtml(chosen)}</td></tr>`;
  });
  const rightList =
    right.length > 0
      ? `<p class="matching-pool"><strong>Options:</strong> ${right.map((r) => escapeHtml(r)).join(" · ")}</p>`
      : "";
  return `${rightList}<table class="matching"><thead><tr><th>Item</th><th>Your match</th></tr></thead><tbody>${rows.join("")}</tbody></table>`;
}

function renderTextAnswerExport(answer: string) {
  const shown = answer.trim() || "—";
  return `<p class="text-answer">${escapeHtml(shown)}</p>`;
}

function renderQuestionExport(q: ReadingQuestionPublic, answer: string, review?: ReadingReviewItem) {
  let body = "";
  switch (q.question_type) {
    case "mcq":
      body = renderMcqExport(q, answer);
      break;
    case "true_false_not_given":
      body = renderTrueFalseExport(answer);
      break;
    case "filling_the_gaps":
      body = renderGapsExport(q, answer);
      break;
    case "matching":
      body = renderMatchingExport(q, answer);
      break;
    default:
      body = renderTextAnswerExport(answer);
  }

  let reviewBlock = "";
  if (review) {
    const userShown = formatAnswerForReviewDisplay(q.question_type, q.options, review.user_answer).trim();
    const correctShown = formatAnswerForReviewDisplay(q.question_type, q.options, review.correct_answer).trim();
    reviewBlock = `
      <div class="review ${review.is_correct ? "review--ok" : "review--bad"}">
        <p><strong>Your answer:</strong> ${escapeHtml(userShown || "—")}</p>
        <p><strong>Correct:</strong> ${escapeHtml(correctShown || "—")}</p>
        ${review.explanation ? `<p><strong>Explanation:</strong> ${escapeHtml(review.explanation)}</p>` : ""}
      </div>`;
  }

  return `
    <article class="question">
      <h4>Question ${q.question_no}</h4>
      <div class="q-text">${questionTextToDisplayHtml(q.question_text)}</div>
      ${body}
      ${reviewBlock}
    </article>`;
}

export function buildMockTestExportHtml(
  input: MockTestExportInput,
  logoNatural = FALLBACK_LOGO_SIZE
): string {
  const { title, passages, questions, answers, reviewItems, branding } = input;
  const siteName = branding.siteName.trim() || "Dhaka English Lab";
  const logoUrl = branding.logoUrl.trim() || "/logo.png";
  const websiteUrl = branding.websiteUrl?.trim() || "";
  const headerLogo = scaleLogoToHeight(logoNatural.width, logoNatural.height, 56);
  const footerLogo = scaleLogoToHeight(logoNatural.width, logoNatural.height, 26);
  const reviewById = new Map((reviewItems ?? []).map((r) => [r.question_id, r]));
  const byPassage = new Map<string, ReadingQuestionPublic[]>();
  for (const p of sortPassages(passages)) {
    byPassage.set(p.id, []);
  }
  for (const q of questions) {
    const list = byPassage.get(q.passage_id) ?? [];
    list.push(q);
    byPassage.set(q.passage_id, list);
  }
  for (const [id, list] of byPassage) {
    byPassage.set(id, sortQuestions(list));
  }

  const partsHtml = sortPassages(passages)
    .map((passage, idx) => {
      const partQs = byPassage.get(passage.id) ?? [];
      const questionsHtml = partQs
        .map((q) =>
          renderQuestionExport(q, answers[q.id] ?? "", reviewById.get(q.id))
        )
        .join("");
      const passageBody = passage.passage_text.trim()
        ? `<div class="passage-text">${escapeHtml(passage.passage_text)}</div>`
        : "<p><em>No passage text.</em></p>";
      const imageHtml = passage.passage_image
        ? `<p class="passage-image-note"><em>Image in online test:</em> ${escapeHtml(passage.passage_image)}</p>`
        : "";
      return `
        <section class="part">
          <h2>${partLabel(idx)}</h2>
          <h3>${escapeHtml(passage.title)}</h3>
          ${imageHtml}
          ${passageBody}
          <div class="questions">
            <h3>Questions</h3>
            ${questionsHtml || "<p><em>No questions for this part.</em></p>"}
          </div>
        </section>`;
    })
    .join("");

  const exportedAt = new Date().toLocaleString();
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(title)} — Mock test export</title>
  <style>
    * { box-sizing: border-box; }
    body { font-family: Georgia, "Times New Roman", serif; font-size: 14px; line-height: 1.55; color: #1a2440; margin: 0; padding: 1.5rem; max-width: 52rem; }
    .pdf-brand { display: flex; align-items: center; gap: 0.85rem; padding-bottom: 1rem; margin-bottom: 1rem; border-bottom: 2px solid #c7a762; }
    .pdf-brand-logo, .pdf-footer-logo { display: block; flex-shrink: 0; border: 0; }
    .pdf-brand-name { font-family: system-ui, sans-serif; font-size: 1.35rem; font-weight: 700; margin: 0; color: #1b253d; }
    .pdf-brand-tagline { font-family: system-ui, sans-serif; font-size: 0.82rem; color: #5b6877; margin: 0.15rem 0 0; }
    h1 { font-family: system-ui, sans-serif; font-size: 1.2rem; margin: 0 0 0.25rem; color: #1a2440; }
    .meta { font-family: system-ui, sans-serif; font-size: 0.85rem; color: #5b6877; margin-bottom: 1.5rem; }
    .pdf-footer { display: flex; align-items: center; gap: 0.55rem; margin-top: 2rem; padding-top: 0.85rem; border-top: 1px solid #e3e8f2; font-family: system-ui, sans-serif; font-size: 0.8rem; color: #5b6877; }
    h2 { font-family: system-ui, sans-serif; font-size: 1.1rem; margin: 1.75rem 0 0.5rem; border-bottom: 2px solid #c7a762; padding-bottom: 0.25rem; }
    h3 { font-family: system-ui, sans-serif; font-size: 1rem; margin: 1rem 0 0.5rem; }
    h4 { font-family: system-ui, sans-serif; font-size: 0.95rem; margin: 0 0 0.35rem; }
    .passage-text { white-space: pre-wrap; margin-bottom: 1.25rem; }
    .question { margin: 1rem 0; padding: 0.75rem 0; border-top: 1px solid #e3e8f2; }
    .q-text { margin: 0 0 0.5rem; }
    ul.options { margin: 0.25rem 0 0; padding-left: 1.25rem; font-family: system-ui, sans-serif; }
    ul.options li.selected { font-weight: 600; }
    .your-answer { color: #1f4e8c; font-weight: 600; }
    ul.gaps { list-style: none; padding: 0; margin: 0.25rem 0 0; font-family: system-ui, sans-serif; }
    ul.gaps li { margin: 0.35rem 0; }
    .gap-answer { font-weight: 600; }
    table.matching { width: 100%; border-collapse: collapse; font-family: system-ui, sans-serif; font-size: 0.9rem; margin-top: 0.35rem; }
    table.matching th, table.matching td { border: 1px solid #d4dae6; padding: 0.35rem 0.5rem; text-align: left; }
    .text-answer { font-family: system-ui, sans-serif; font-weight: 600; }
    .review { font-family: system-ui, sans-serif; font-size: 0.9rem; margin-top: 0.5rem; padding: 0.5rem; border-radius: 4px; }
    .review--ok { background: #ecfdf5; border: 1px solid #a7f3d0; }
    .review--bad { background: #fff1f2; border: 1px solid #fecdd3; }
    @media print {
      body { padding: 0.5in; max-width: none; }
      .part { page-break-inside: avoid; }
    }
  </style>
</head>
<body>
  <header class="pdf-brand">
    <img
      class="pdf-brand-logo"
      src="${escapeHtml(logoUrl)}"
      alt="${escapeHtml(siteName)} logo"
      width="${headerLogo.width}"
      height="${headerLogo.height}"
      style="width:${headerLogo.width}px;height:${headerLogo.height}px;"
      crossorigin="anonymous"
    />
    <div>
      <p class="pdf-brand-name">${escapeHtml(siteName)}</p>
      <p class="pdf-brand-tagline">IELTS Reading mock test${websiteUrl ? ` · ${escapeHtml(websiteUrl)}` : ""}</p>
    </div>
  </header>
  <h1>${escapeHtml(title)}</h1>
  <p class="meta">Exported ${escapeHtml(exportedAt)}</p>
  ${partsHtml}
  <footer class="pdf-footer">
    <img
      class="pdf-footer-logo"
      src="${escapeHtml(logoUrl)}"
      alt=""
      width="${footerLogo.width}"
      height="${footerLogo.height}"
      style="width:${footerLogo.width}px;height:${footerLogo.height}px;"
      crossorigin="anonymous"
    />
    <span>${escapeHtml(siteName)}${websiteUrl ? ` · ${escapeHtml(websiteUrl)}` : ""}</span>
  </footer>
</body>
</html>`;
}

export async function downloadMockTestExportPdf(input: MockTestExportInput): Promise<void> {
  const logoNatural = await loadImageNaturalSize(input.branding.logoUrl);
  const html = buildMockTestExportHtml(input, logoNatural);
  const iframe = document.createElement("iframe");
  iframe.setAttribute("aria-hidden", "true");
  iframe.style.cssText = "position:fixed;left:-10000px;top:0;width:794px;height:0;border:0;visibility:hidden;";
  document.body.appendChild(iframe);

  const doc = iframe.contentDocument;
  if (!doc) {
    document.body.removeChild(iframe);
    throw new Error("Could not prepare export document.");
  }

  doc.open();
  doc.write(html);
  doc.close();

  await new Promise<void>((resolve) => {
    const win = iframe.contentWindow;
    if (!win) {
      resolve();
      return;
    }
    if (win.document.readyState === "complete") {
      resolve();
      return;
    }
    iframe.onload = () => resolve();
  });
  await waitForDocumentImages(doc);
  await new Promise((resolve) => window.setTimeout(resolve, 200));

  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
    import("html2canvas"),
    import("jspdf"),
  ]);

  const body = doc.body;
  const canvas = await html2canvas(body, {
    scale: 2,
    useCORS: true,
    logging: false,
    backgroundColor: "#ffffff",
    windowWidth: body.scrollWidth,
  });

  document.body.removeChild(iframe);

  const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 8;
  const contentWidth = pageWidth - margin * 2;
  const imgHeight = (canvas.height * contentWidth) / canvas.width;
  const imgData = canvas.toDataURL("image/jpeg", 0.92);

  let heightLeft = imgHeight;
  let offsetY = margin;

  pdf.addImage(imgData, "JPEG", margin, offsetY, contentWidth, imgHeight);
  heightLeft -= pageHeight - margin * 2;

  while (heightLeft > 0) {
    offsetY -= pageHeight - margin * 2;
    pdf.addPage();
    pdf.addImage(imgData, "JPEG", margin, offsetY, contentWidth, imgHeight);
    heightLeft -= pageHeight - margin * 2;
  }

  pdf.save(`${sanitizeFilename(input.title)}-mock-test.pdf`);
}
