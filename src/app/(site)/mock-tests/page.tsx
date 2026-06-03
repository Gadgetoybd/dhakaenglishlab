import ReadingPracticeCatalogClient from "@/components/reading-practice-catalog-client";
import { canonicalMetadata } from "@/lib/canonical-metadata";
import { pageMetadata } from "@/lib/seo-text";
import type { Metadata } from "next";

export const revalidate = 60;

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
  return <ReadingPracticeCatalogClient listBasePath="/mock-tests" />;
}
