import ReadingPracticeCatalogClient from "@/components/reading-practice-catalog-client";
import { canonicalMetadata } from "@/lib/canonical-metadata";
import { pageMetadata } from "@/lib/seo-text";
import type { Metadata } from "next";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  return {
    ...(await canonicalMetadata("/reading/practice")),
    ...pageMetadata(
      "IELTS reading practice list | Dhaka English Lab",
      "Pick a published reading test and start a practice session. Same question bank as mocks — build skills without exam pressure."
    ),
  };
}

export default async function ReadingPracticeCatalogPage() {
  return <ReadingPracticeCatalogClient />;
}
