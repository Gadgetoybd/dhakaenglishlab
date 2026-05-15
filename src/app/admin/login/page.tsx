import Link from "next/link";
import AdminLoginForm from "@/components/admin-login-form";
import { ADMIN_SESSION_COOKIE, verifyAdminSessionToken } from "@/lib/admin-auth";
import { canonicalMetadata } from "@/lib/canonical-metadata";
import { adminPageMetadata } from "@/lib/seo-text";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return {
    ...(await canonicalMetadata("/admin/login")),
    ...adminPageMetadata(
      "Admin login | Dhaka English Lab",
      "Secure staff login for Dhaka English Lab. Manage live courses, admissions, newsletter data, and reading mocks."
    ),
  };
}

export default async function AdminLoginPage() {
  const cookieStore = await cookies();
  const session = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  if (verifyAdminSessionToken(session)) {
    redirect("/admin");
  }

  return (
    <main className="grid min-h-screen place-items-center bg-[#eef2f9] p-4">
      <section className="w-full max-w-md rounded-2xl border border-[#dce5f5] bg-white p-6 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#7b8db5]">
          Dhaka English Lab
        </p>
        <h1 className="mt-2 text-2xl font-bold text-[#1b2559]">Admin Login</h1>
        <p className="mt-1 text-sm text-[#6e7b9a]">Sign in to manage courses and admissions.</p>

        <div className="mt-5">
          <AdminLoginForm />
        </div>

        <Link href="/" className="mt-4 inline-block text-sm text-[#3453a8] hover:underline">
          Back to website
        </Link>
      </section>
    </main>
  );
}
