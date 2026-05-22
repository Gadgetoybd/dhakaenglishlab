import { canonicalMetadata } from "@/lib/canonical-metadata";
import { getSiteContent } from "@/lib/content-repository";
import HomePageClient from "@/components/home-page-client";
import { listPublishedLiveCourses } from "@/lib/live-course-repository";
import { isStudentSessionActive } from "@/lib/student-session-server";
import type { Metadata } from "next";
import { preload } from "react-dom";

export const dynamic = "force-dynamic";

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

  const [content, studentLoggedIn, liveCourses] = await Promise.all([
    getSiteContent(),
    isStudentSessionActive(),
    listPublishedLiveCourses().catch(() => []),
  ]);
  return (
    <HomePageClient content={content} studentLoggedIn={studentLoggedIn} liveCourses={liveCourses} />
  );
}
