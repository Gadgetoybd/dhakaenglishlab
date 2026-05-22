import Link from "next/link";
import StudentRegisterForm from "@/components/student-register-form";
import { canonicalMetadata } from "@/lib/canonical-metadata";
import { pageMetadata } from "@/lib/seo-text";
import { STUDENT_SESSION_COOKIE, verifyStudentSessionToken } from "@/lib/student-auth";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return {
    ...(await canonicalMetadata("/student/register")),
    ...pageMetadata(
      "Student registration | Dhaka English Lab",
      "Create a free student account for Dhaka English Lab to track IELTS reading mocks, results, and course messages."
    ),
  };
}

export default async function StudentRegisterPage() {
  const cookieStore = await cookies();
  const session = verifyStudentSessionToken(cookieStore.get(STUDENT_SESSION_COOKIE)?.value);
  if (session) {
    redirect("/student");
  }

  return (
    <main className="relative grid min-h-screen place-items-center overflow-hidden bg-gradient-to-br from-[#eef2f9] via-[#f5f8ff] to-[#e7efff] p-4">
      <div className="pointer-events-none absolute -top-24 -right-16 h-72 w-72 rounded-full bg-[#3453a81a] blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-12 h-72 w-72 rounded-full bg-[#1f2d571a] blur-3xl" />

      <section className="relative w-full max-w-md rounded-3xl border border-[#dce5f5] bg-white/95 p-7 shadow-[0_24px_55px_rgba(31,45,87,0.14)] backdrop-blur">
        <p className="inline-flex rounded-full border border-[#cbd8f4] bg-[#f7faff] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6f84b8]">
          Dhaka English Lab
        </p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-[#1b2559]">Student Registration</h1>
        <p className="mt-1.5 text-sm text-[#6e7b9a]">Create your account to start learning.</p>

        <div className="mt-6">
          <StudentRegisterForm />
        </div>

        <p className="mt-5 rounded-xl bg-[#f7faff] px-3 py-2.5 text-center text-sm text-[#6e7b9a]">
          Already have an account?{" "}
          <Link href="/student/login" className="font-semibold text-[#3453a8] hover:underline">
            Login now
          </Link>
        </p>
        <p className="mt-3 text-center text-sm">
          <Link href="/" className="font-medium text-[#3453a8] hover:underline">
            Back to website
          </Link>
        </p>
      </section>
    </main>
  );
}
