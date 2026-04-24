import { NextResponse } from "next/server";
import { STUDENT_SESSION_COOKIE, createStudentSessionToken, getStudentSessionMaxAge } from "@/lib/student-auth";
import { loginStudent } from "@/lib/student-repository";

export const runtime = "nodejs";

function withNoStore(response: NextResponse) {
  response.headers.set("Cache-Control", "no-store");
  return response;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { email?: string; password?: string };
    const student = await loginStudent({
      email: body.email || "",
      password: body.password || "",
    });

    const token = createStudentSessionToken(student.id);
    const response = NextResponse.json({ ok: true, student });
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
        { ok: false, error: error instanceof Error ? error.message : "Login failed." },
        { status: 401 }
      )
    );
  }
}
