import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { getSiteContent } from "@/lib/content-repository";
import { ADMIN_OVERVIEW_CACHE_TAG } from "@/lib/admin-sidebar-overview";
import {
  STUDENT_SESSION_COOKIE,
  createStudentSessionToken,
  getStudentSessionMaxAge,
} from "@/lib/student-auth";
import { sendStudentWelcomeEmail } from "@/lib/student-email";
import { registerStudent } from "@/lib/student-repository";

export const runtime = "nodejs";

function withNoStore(response: NextResponse) {
  response.headers.set("Cache-Control", "no-store");
  return response;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      fullName?: string;
      email?: string;
      password?: string;
    };

    const student = await registerStudent({
      fullName: body.fullName || "",
      email: body.email || "",
      password: body.password || "",
    });
    let mailSent = false;
    try {
      const content = await getSiteContent();
      mailSent = await sendStudentWelcomeEmail({
        fullName: student.full_name,
        email: student.email,
        smtpSettings: content.smtp,
      });
    } catch (error) {
      console.error("Failed to send student welcome email:", error);
    }

    const token = createStudentSessionToken(student.id);
    revalidateTag(ADMIN_OVERVIEW_CACHE_TAG, "max");
    const response = NextResponse.json({ ok: true, student, mailSent });
    response.cookies.set(STUDENT_SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: "strict",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: getStudentSessionMaxAge(),
    });

    return withNoStore(response);
  } catch (error) {
    return withNoStore(
      NextResponse.json(
        { ok: false, error: error instanceof Error ? error.message : "Failed to register." },
        { status: 400 }
      )
    );
  }
}
