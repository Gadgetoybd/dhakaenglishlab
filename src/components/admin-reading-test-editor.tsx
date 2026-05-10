"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import type { ReadingPdfTest, SiteContent } from "@/lib/types";

type Props = {
  content: SiteContent;
  mode: "create" | "edit";
  testId?: string;
};

function getReadingTests(content: SiteContent): ReadingPdfTest[] {
  if (content.reading?.tests && content.reading.tests.length) {
    return content.reading.tests.map((item) => ({ ...item }));
  }

  return [
    {
      id: "test-1",
      title: "Test 1",
      pdfUrl: content.reading?.pdfUrl || "/reading-tests/cambridge-ielts-18-academic-reading-test-1.pdf",
    },
  ];
}

export default function AdminReadingTestEditor({ content, mode, testId }: Props) {
  const router = useRouter();
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [status, setStatus] = useState("");

  const tests = useMemo(() => getReadingTests(content), [content]);
  const editingTest = mode === "edit" ? tests.find((item) => item.id === testId) : undefined;

  const [title, setTitle] = useState(editingTest?.title || "");
  const [pdfUrl, setPdfUrl] = useState(editingTest?.pdfUrl || "");
  const [setAsActive, setSetAsActive] = useState(
    mode === "create" ? true : editingTest?.id === content.reading?.activeTestId
  );

  const onUploadPdf = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    setStatus("Uploading PDF...");
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/admin/upload-reading-pdf", {
        method: "POST",
        body: formData,
      });
      const data = (await res.json()) as { ok: boolean; url?: string; error?: string };
      if (!res.ok || !data.ok || !data.url) {
        throw new Error(data.error || "Upload failed.");
      }

      setPdfUrl(data.url);
      setStatus("PDF uploaded. Save test to apply changes.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Upload failed.");
    } finally {
      setIsUploading(false);
      event.target.value = "";
    }
  };

  const onSave = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!title.trim()) {
      setStatus("Test title is required.");
      return;
    }
    if (!pdfUrl.trim()) {
      setStatus("PDF URL is required.");
      return;
    }

    setIsSaving(true);
    setStatus("Saving...");
    try {
      const existingTests = getReadingTests(content);
      let nextTests = existingTests;
      const targetTestId = testId || `test-${Date.now()}`;

      if (mode === "create") {
        nextTests = [
          ...existingTests,
          {
            id: targetTestId,
            title: title.trim(),
            pdfUrl: pdfUrl.trim(),
          },
        ];
      } else {
        if (!testId || !existingTests.some((item) => item.id === testId)) {
          throw new Error("Reading test not found.");
        }
        nextTests = existingTests.map((item) =>
          item.id === testId
            ? {
                ...item,
                title: title.trim(),
                pdfUrl: pdfUrl.trim(),
              }
            : item
        );
      }

      const nextActiveTestId = setAsActive ? targetTestId : content.reading?.activeTestId || nextTests[0]?.id;
      const activePdfUrl =
        nextTests.find((item) => item.id === nextActiveTestId)?.pdfUrl ||
        nextTests[0]?.pdfUrl ||
        content.reading?.pdfUrl ||
        "";

      const payload: SiteContent = {
        ...content,
        reading: {
          ...content.reading,
          pdfUrl: activePdfUrl,
          activeTestId: nextActiveTestId,
          tests: nextTests,
        },
      };

      const res = await fetch("/api/content", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: payload }),
      });
      const data = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Failed to save.");
      }

      router.push("/admin");
      router.refresh();
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Save failed.");
    } finally {
      setIsSaving(false);
    }
  };

  if (mode === "edit" && !editingTest) {
    return (
      <div className="mx-auto w-full max-w-2xl rounded-2xl border border-[#dce5f5] bg-white p-6 shadow-sm">
        <h1 className="text-xl font-bold">Reading test not found</h1>
        <p className="mt-2 text-sm text-[#6e7b9a]">
          The requested test id does not exist. Please return to admin dashboard.
        </p>
        <Link href="/admin" className="mt-4 inline-flex rounded-lg border border-[#d8e2f5] px-4 py-2 text-sm">
          Back to Admin
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#eef2f9] p-4 md:p-6">
      <div className="mx-auto w-full max-w-3xl rounded-2xl border border-[#dce5f5] bg-white p-6 shadow-sm">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs uppercase tracking-[0.12em] text-[#6e7b9a]">Reading PDF Manager</p>
            <h1 className="text-xl font-bold text-[#1f2d57]">
              {mode === "create" ? "Add New Reading Test" : "Edit Reading Test"}
            </h1>
          </div>
          <Link href="/admin" className="rounded-lg border border-[#d8e2f5] px-4 py-2 text-sm">
            Back to Admin
          </Link>
        </div>

        <form onSubmit={onSave} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium">Test Title</label>
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              className="w-full rounded-xl border border-[#d8e2f5] px-3 py-2"
              placeholder="Cambridge IELTS 20 Academic Reading Test 4"
              required
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">PDF URL</label>
            <input
              value={pdfUrl}
              onChange={(event) => setPdfUrl(event.target.value)}
              className="w-full rounded-xl border border-[#d8e2f5] px-3 py-2"
              placeholder="/reading-tests/your-file.pdf"
              required
            />
          </div>

          <div className="rounded-xl border border-[#e3ebfa] bg-[#fbfcff] p-4">
            <p className="mb-2 text-sm font-medium text-[#1f2d57]">Upload PDF</p>
            <label className="inline-flex cursor-pointer items-center rounded-full border border-[#d8e2f5] bg-white px-4 py-2 text-sm font-medium">
              {isUploading ? "Uploading..." : "Upload PDF"}
              <input
                type="file"
                accept="application/pdf"
                className="hidden"
                onChange={onUploadPdf}
                disabled={isUploading}
              />
            </label>
          </div>

          <label className="flex items-center gap-2 rounded-xl border border-[#e3ebfa] bg-[#fbfcff] px-3 py-2 text-sm">
            <input
              type="checkbox"
              checked={setAsActive}
              onChange={(event) => setSetAsActive(event.target.checked)}
            />
            Set as active test after save
          </label>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={isSaving}
              className="cursor-pointer rounded-full bg-[#1f2d57] px-5 py-2.5 font-semibold text-white"
            >
              {isSaving ? "Saving..." : mode === "create" ? "Create Test" : "Save Changes"}
            </button>
            {pdfUrl ? (
              <a
                href={pdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full border border-[#d8e2f5] bg-white px-4 py-2 text-sm"
              >
                Open PDF
              </a>
            ) : null}
          </div>

          <p className="text-sm text-[#6e7b9a]">{status}</p>
        </form>
      </div>
    </div>
  );
}
