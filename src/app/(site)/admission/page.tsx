import AdmissionPageClient from "@/components/admission-page-client";
import { canonicalMetadata } from "@/lib/canonical-metadata";
import { getSiteContent } from "@/lib/content-repository";
import { listPublishedLiveCourses } from "@/lib/live-course-repository";
import { pageMetadata } from "@/lib/seo-text";
import type { Metadata } from "next";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  return {
    ...(await canonicalMetadata("/admission")),
    ...pageMetadata(
      "Course admission | Dhaka English Lab",
      "Apply for live courses at Dhaka English Lab. Submit manual payment details; our team verifies and confirms your seat."
    ),
  };
}

type AdmissionPageProps = {
  searchParams?: Promise<{ liveCourse?: string }>;
};

export default async function AdmissionPage({ searchParams }: AdmissionPageProps) {
  const params = searchParams ? await searchParams : undefined;
  const initialLiveCourseId = params?.liveCourse ? Number(params.liveCourse) : undefined;
  const validInitialId =
    Number.isInteger(initialLiveCourseId) && initialLiveCourseId! > 0 ? initialLiveCourseId : undefined;

  const [content, liveCourses] = await Promise.all([
    getSiteContent(),
    listPublishedLiveCourses().catch(() => []),
  ]);

  return (
    <AdmissionPageClient
      content={content}
      liveCourses={liveCourses}
      initialLiveCourseId={validInitialId}
    />
  );
}
