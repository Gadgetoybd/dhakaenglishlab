import AdminDashboard from "@/components/admin-dashboard";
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
    ...(await canonicalMetadata("/admin")),
    ...adminPageMetadata(
      "Admin dashboard | Dhaka English Lab",
      "Staff-only dashboard for Dhaka English Lab: site content, courses, admissions, and mock test management."
    ),
  };
}

export default async function AdminPage() {
  const cookieStore = await cookies();
  const session = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  if (!verifyAdminSessionToken(session)) {
    redirect("/admin/login");
  }

  const content = await getSiteContent();
  return <AdminDashboard initialContent={content} />;
}
