"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { skillTracksForDisplay } from "@/lib/skill-tracks";
import type { SiteContent } from "@/lib/types";

type AdminDashboardProps = {
  initialContent: SiteContent;
};

function toLineList(items: string[] = []) {
  return items.join("\n");
}

function toPipeLines<T extends Record<string, string>>(items: T[], keys: (keyof T)[]) {
  return items.map((item) => keys.map((key) => item[key] ?? "").join(" | ")).join("\n");
}

function parseLineList(value: string) {
  return value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

function parsePipe(value: string, keys: string[]) {
  return parseLineList(value).map((line, i) => {
    const parts = line.split("|").map((v) => v.trim());
    if (parts.length < keys.length) {
      throw new Error(`Line ${i + 1} requires ${keys.length} values separated by "|".`);
    }
    const row: Record<string, string> = {};
    keys.forEach((key, idx) => {
      row[key] = parts[idx] ?? "";
    });
    return row;
  });
}

export default function AdminDashboard({ initialContent }: AdminDashboardProps) {
  const [status, setStatus] = useState("No changes yet.");

  const [form, setForm] = useState({
    siteName: initialContent.branding.siteName,
    pageTitle: initialContent.branding.pageTitle,
    metaDescription: initialContent.branding.metaDescription,
    whatsappNumber: initialContent.branding.whatsappNumber,
    heroTitle: initialContent.hero.title,
    heroSubtitle: initialContent.hero.subtitle,
    skillTracks: toLineList(skillTracksForDisplay(initialContent.skillTracks)),
    lessons: toPipeLines(initialContent.featuredLessons, [
      "title",
      "description",
      "image",
      "link",
    ]),
    faq: toPipeLines(initialContent.faq, ["question", "answer"]),
  });

  const stats = useMemo(() => {
    return {
      tracks: skillTracksForDisplay(parseLineList(form.skillTracks)).length,
      lessons: parseLineList(form.lessons).length,
      faq: parseLineList(form.faq).length,
    };
  }, [form.faq, form.lessons, form.skillTracks]);

  const onChange =
    (key: keyof typeof form) =>
    (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setForm((prev) => ({ ...prev, [key]: event.target.value }));
    };

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    try {
      const content: SiteContent = {
        ...initialContent,
        branding: {
          ...initialContent.branding,
          siteName: form.siteName.trim(),
          logoText: form.siteName.trim(),
          pageTitle: form.pageTitle.trim(),
          metaDescription: form.metaDescription.trim(),
          whatsappNumber: form.whatsappNumber.trim(),
        },
        hero: {
          ...initialContent.hero,
          title: form.heroTitle.trim(),
          subtitle: form.heroSubtitle.trim(),
        },
        skillTracks: skillTracksForDisplay(parseLineList(form.skillTracks)),
        featuredLessons: parsePipe(form.lessons, [
          "title",
          "description",
          "image",
          "link",
        ]) as SiteContent["featuredLessons"],
        faq: parsePipe(form.faq, ["question", "answer"]) as SiteContent["faq"],
      };

      const res = await fetch("/api/content", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });

      if (!res.ok) {
        throw new Error("Failed to save changes.");
      }

      setStatus(`Saved successfully at ${new Date().toLocaleTimeString()}`);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Save failed.");
    }
  };

  return (
    <div className="min-h-screen bg-[#f4f7ff] text-[#1f2d57]">
      <header className="sticky top-0 z-20 border-b border-[#d8e2f5] bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-18 w-[min(1180px,92%)] items-center justify-between">
          <h1 className="text-xl font-bold">Admin Dashboard</h1>
          <Link href="/" className="rounded-full border border-[#d8e2f5] px-4 py-2 text-sm">
            View Site
          </Link>
        </div>
      </header>

      <main className="mx-auto grid w-[min(1180px,92%)] gap-4 py-6 lg:grid-cols-[270px_1fr]">
        <aside className="rounded-2xl border border-[#d8e2f5] bg-[#121a2f] p-5 text-[#eaf0ff]">
          <h3 className="font-semibold">Overview</h3>
          <div className="mt-4 space-y-3 text-sm">
            <p>Skill Cards: {stats.tracks}</p>
            <p>Lessons: {stats.lessons}</p>
            <p>FAQ: {stats.faq}</p>
          </div>
          <p className="mt-6 text-xs text-[#9cb0dd]">
            One item per line for simple UI planning.
          </p>
        </aside>

        <section className="space-y-4">
          <form onSubmit={onSubmit} className="space-y-4">
            <div className="rounded-2xl border border-[#d8e2f5] bg-white p-5">
              <h2 className="mb-3 text-lg font-semibold">Branding & SEO</h2>
              <div className="grid gap-3 md:grid-cols-2">
                <input
                  value={form.siteName}
                  onChange={onChange("siteName")}
                  className="rounded-xl border border-[#d8e2f5] px-3 py-2"
                  placeholder="Site name"
                />
                <input
                  value={form.pageTitle}
                  onChange={onChange("pageTitle")}
                  className="rounded-xl border border-[#d8e2f5] px-3 py-2"
                  placeholder="Page title"
                />
              </div>
              <textarea
                value={form.metaDescription}
                onChange={onChange("metaDescription")}
                className="mt-3 min-h-24 w-full rounded-xl border border-[#d8e2f5] px-3 py-2"
                placeholder="Meta description"
              />
              <input
                value={form.whatsappNumber}
                onChange={onChange("whatsappNumber")}
                className="mt-3 w-full rounded-xl border border-[#d8e2f5] px-3 py-2"
                placeholder="WhatsApp number"
              />
            </div>

            <div className="rounded-2xl border border-[#d8e2f5] bg-white p-5">
              <h2 className="mb-3 text-lg font-semibold">Hero</h2>
              <input
                value={form.heroTitle}
                onChange={onChange("heroTitle")}
                className="w-full rounded-xl border border-[#d8e2f5] px-3 py-2"
                placeholder="Hero title"
              />
              <textarea
                value={form.heroSubtitle}
                onChange={onChange("heroSubtitle")}
                className="mt-3 min-h-24 w-full rounded-xl border border-[#d8e2f5] px-3 py-2"
                placeholder="Hero subtitle"
              />
            </div>

            <div className="rounded-2xl border border-[#d8e2f5] bg-white p-5">
              <h2 className="mb-3 text-lg font-semibold">Skills Section</h2>
              <textarea
                value={form.skillTracks}
                onChange={onChange("skillTracks")}
                className="min-h-48 w-full rounded-xl border border-[#d8e2f5] px-3 py-2 font-mono text-sm"
                placeholder={"Reading\nListening\nWriting\nSpeaking"}
              />
            </div>

            <div className="rounded-2xl border border-[#d8e2f5] bg-white p-5">
              <h2 className="mb-3 text-lg font-semibold">Featured Lessons</h2>
              <p className="mb-2 text-sm text-[#6e7b9a]">
                Format: Title | Description | Image URL | Link
              </p>
              <textarea
                value={form.lessons}
                onChange={onChange("lessons")}
                className="min-h-56 w-full rounded-xl border border-[#d8e2f5] px-3 py-2 font-mono text-sm"
              />
            </div>

            <div className="rounded-2xl border border-[#d8e2f5] bg-white p-5">
              <h2 className="mb-3 text-lg font-semibold">FAQ</h2>
              <p className="mb-2 text-sm text-[#6e7b9a]">Format: Question | Answer</p>
              <textarea
                value={form.faq}
                onChange={onChange("faq")}
                className="min-h-48 w-full rounded-xl border border-[#d8e2f5] px-3 py-2 font-mono text-sm"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                className="rounded-full bg-[#1f2d57] px-5 py-2.5 font-semibold text-white"
              >
                Save to Supabase
              </button>
              <p className="text-sm text-[#6e7b9a]">{status}</p>
            </div>
          </form>
        </section>
      </main>
    </div>
  );
}
