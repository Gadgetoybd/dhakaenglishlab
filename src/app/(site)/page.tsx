import { canonicalMetadata } from "@/lib/canonical-metadata";
import { getSiteContent } from "@/lib/content-repository";
import HomePageClient from "@/components/home-page-client";
import { listPublishedLiveCourses } from "@/lib/live-course-repository";
import { listPublishedReadingTests } from "@/lib/reading-repository";
import type { Metadata } from "next";
import { preload } from "react-dom";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const canon = await canonicalMetadata("/");
  const url = canon.alternates?.canonical;
  return {
    ...canon,
    ...(typeof url === "string" ? { openGraph: { url } } : {}),
  };
}

export default async function HomePage() {
  preload("/images/hero-team-bg.png", { as: "image" });

  const [content, liveCourses, publishedTests] = await Promise.all([
    getSiteContent(),
    listPublishedLiveCourses().catch(() => []),
    listPublishedReadingTests().catch(() => []),
  ]);
  return (
    <HomePageClient content={content} liveCourses={liveCourses} publishedTests={publishedTests} />
  );
}
