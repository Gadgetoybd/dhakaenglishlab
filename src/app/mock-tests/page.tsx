import ReadingPracticeCatalogClient from "@/components/reading-practice-catalog-client";
import { canonicalMetadata } from "@/lib/canonical-metadata";
import { pageMetadata } from "@/lib/seo-text";
import { isStudentSessionActive } from "@/lib/student-session-server";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return {
    ...(await canonicalMetadata("/mock-tests")),
    ...pageMetadata(
      "IELTS mock tests | Dhaka English Lab",
      "Browse published IELTS-style reading mocks. Timed practice with real question types to build exam confidence online."
    ),
  };
}

export default async function MockTestsCatalogPage() {
  const studentLoggedIn = await isStudentSessionActive();
  return <ReadingPracticeCatalogClient studentLoggedIn={studentLoggedIn} listBasePath="/mock-tests" />;
}
