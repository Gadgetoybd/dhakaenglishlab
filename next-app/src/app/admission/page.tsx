import AdmissionPageClient from "@/components/admission-page-client";
import { getSiteContent } from "@/lib/content-repository";
import { listPublishedLiveCourses } from "@/lib/live-course-repository";
import { isStudentSessionActive } from "@/lib/student-session-server";

export const dynamic = "force-dynamic";

type AdmissionPageProps = {
  searchParams?: Promise<{ liveCourse?: string }>;
};

export default async function AdmissionPage({ searchParams }: AdmissionPageProps) {
  const params = searchParams ? await searchParams : undefined;
  const initialLiveCourseId = params?.liveCourse ? Number(params.liveCourse) : undefined;
  const validInitialId =
    Number.isInteger(initialLiveCourseId) && initialLiveCourseId! > 0 ? initialLiveCourseId : undefined;

  const [content, studentLoggedIn, liveCourses] = await Promise.all([
    getSiteContent(),
    isStudentSessionActive(),
    listPublishedLiveCourses().catch(() => []),
  ]);

  return (
    <AdmissionPageClient
      content={content}
      studentLoggedIn={studentLoggedIn}
      liveCourses={liveCourses}
      initialLiveCourseId={validInitialId}
    />
  );
}
