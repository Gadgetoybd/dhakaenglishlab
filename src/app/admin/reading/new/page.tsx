import AdminReadingTestEditor from "@/components/admin-reading-test-editor";
import { ADMIN_SESSION_COOKIE, verifyAdminSessionToken } from "@/lib/admin-auth";
import { canonicalMetadata } from "@/lib/canonical-metadata";
import { getSiteContent } from "@/lib/content-repository";
import { adminPageMetadata } from "@/lib/seo-text";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return {
    ...(await canonicalMetadata("/admin/reading/new")),
    ...adminPageMetadata(
      "New reading test | Admin | Dhaka English Lab",
      "Create a new IELTS reading mock: title, PDF link, publish flag, and passages. Staff-only admin tool."
    ),
  };
}

export default async function AdminReadingNewPage() {
  const cookieStore = await cookies();
  const session = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  if (!verifyAdminSessionToken(session)) {
    redirect("/admin/login");
  }

  const content = await getSiteContent();
  return <AdminReadingTestEditor content={content} mode="create" />;
}
