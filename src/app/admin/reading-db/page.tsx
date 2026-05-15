import { redirect } from "next/navigation";
import { canonicalMetadata } from "@/lib/canonical-metadata";
import { adminPageMetadata } from "@/lib/seo-text";
import type { Metadata } from "next";

export async function generateMetadata(): Promise<Metadata> {
  return {
    ...(await canonicalMetadata("/admin/reading-db")),
    ...adminPageMetadata(
      "Reading DB (redirect) | Admin",
      "This admin URL redirects to the mock tests overview. Use the reading builder from the new admin hub."
    ),
  };
}

/** Legacy URL: landing is the mock-test overview (all skills explained). */
export default function AdminReadingDbRedirectPage() {
  redirect("/admin/mock-tests");
}
