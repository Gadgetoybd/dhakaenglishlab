import AdminReadingTestEditor from "@/components/admin-reading-test-editor";
import { ADMIN_SESSION_COOKIE, verifyAdminSessionToken } from "@/lib/admin-auth";
import { canonicalMetadata } from "@/lib/canonical-metadata";
import { getSiteContent } from "@/lib/content-repository";
import { adminPageMetadata } from "@/lib/seo-text";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

type AdminReadingEditPageProps = {
  params: Promise<{
    testId: string;
  }>;
};

export async function generateMetadata({ params }: AdminReadingEditPageProps): Promise<Metadata> {
  const { testId } = await params;
  return {
    ...(await canonicalMetadata(`/admin/reading/${testId}`)),
    ...adminPageMetadata(
      "Edit reading test | Admin | Dhaka English Lab",
      `Update reading mock ${testId.slice(0, 12)}: PDF, passages, questions, and publish status in the admin editor.`
    ),
  };
}

export default async function AdminReadingEditPage({ params }: AdminReadingEditPageProps) {
  const cookieStore = await cookies();
  const session = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  if (!verifyAdminSessionToken(session)) {
    redirect("/admin/login");
  }

  const { testId } = await params;
  const content = await getSiteContent();
  return <AdminReadingTestEditor content={content} mode="edit" testId={testId} />;
}
