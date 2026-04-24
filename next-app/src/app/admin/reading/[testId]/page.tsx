import AdminReadingTestEditor from "@/components/admin-reading-test-editor";
import { ADMIN_SESSION_COOKIE, verifyAdminSessionToken } from "@/lib/admin-auth";
import { getSiteContent } from "@/lib/content-repository";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

type AdminReadingEditPageProps = {
  params: Promise<{
    testId: string;
  }>;
};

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
