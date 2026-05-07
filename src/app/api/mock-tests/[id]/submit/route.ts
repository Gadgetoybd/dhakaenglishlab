import { cookies } from "next/headers";
import { createMockTestAttempt, submitMockTestAttempt } from "@/lib/mock-test-repository";
import { STUDENT_SESSION_COOKIE, verifyStudentSessionToken } from "@/lib/student-auth";
import type { MockAttemptAnswer } from "@/lib/types";

export const runtime = "nodejs";

type RouteProps = {
  params: Promise<{ id: string }>;
};

function withNoStore(response: Response) {
  response.headers.set("Cache-Control", "no-store");
  return response;
}

export async function POST(request: Request, { params }: RouteProps) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(STUDENT_SESSION_COOKIE)?.value;
    const session = verifyStudentSessionToken(token);
    if (!session) {
      return withNoStore(Response.json({ ok: false, error: "Unauthorized." }, { status: 401 }));
    }

    const { id } = await params;
    const body = (await request.json()) as { answers?: MockAttemptAnswer[]; autoSubmit?: boolean };
    const attempt = await createMockTestAttempt(id, session.sid);
    const submitted = await submitMockTestAttempt({
      attemptId: attempt.id,
      studentId: session.sid,
      answers: body.answers || [],
      autoSubmit: Boolean(body.autoSubmit),
    });
    return withNoStore(Response.json({ ok: true, attempt: submitted }));
  } catch (error) {
    return withNoStore(
      Response.json(
        { ok: false, error: error instanceof Error ? error.message : "Failed to submit attempt." },
        { status: 500 }
      )
    );
  }
}
