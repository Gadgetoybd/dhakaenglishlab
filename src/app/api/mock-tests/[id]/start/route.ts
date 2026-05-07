import { cookies } from "next/headers";
import { createMockTestAttempt } from "@/lib/mock-test-repository";
import { STUDENT_SESSION_COOKIE, verifyStudentSessionToken } from "@/lib/student-auth";

export const runtime = "nodejs";

type RouteProps = {
  params: Promise<{ id: string }>;
};

function withNoStore(response: Response) {
  response.headers.set("Cache-Control", "no-store");
  return response;
}

export async function POST(_: Request, { params }: RouteProps) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(STUDENT_SESSION_COOKIE)?.value;
    const session = verifyStudentSessionToken(token);
    if (!session) {
      return withNoStore(Response.json({ ok: false, error: "Unauthorized." }, { status: 401 }));
    }

    const { id } = await params;
    const attempt = await createMockTestAttempt(id, session.sid);
    return withNoStore(Response.json({ ok: true, attempt }));
  } catch (error) {
    return withNoStore(
      Response.json(
        { ok: false, error: error instanceof Error ? error.message : "Failed to start attempt." },
        { status: 500 }
      )
    );
  }
}
