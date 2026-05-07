import { cookies } from "next/headers";
import { ADMIN_SESSION_COOKIE, verifyAdminSessionToken } from "@/lib/admin-auth";
import { listAllMockTestAttempts, listStudentMockTestAttempts } from "@/lib/mock-test-repository";
import { STUDENT_SESSION_COOKIE, verifyStudentSessionToken } from "@/lib/student-auth";

export const runtime = "nodejs";

function withNoStore(response: Response) {
  response.headers.set("Cache-Control", "no-store");
  return response;
}

export async function GET() {
  try {
    const cookieStore = await cookies();
    const adminToken = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
    if (verifyAdminSessionToken(adminToken)) {
      const attempts = await listAllMockTestAttempts();
      return withNoStore(Response.json({ ok: true, attempts }));
    }

    const studentToken = cookieStore.get(STUDENT_SESSION_COOKIE)?.value;
    const studentSession = verifyStudentSessionToken(studentToken);
    if (!studentSession) {
      return withNoStore(Response.json({ ok: false, error: "Unauthorized." }, { status: 401 }));
    }
    const attempts = await listStudentMockTestAttempts(studentSession.sid);
    return withNoStore(Response.json({ ok: true, attempts }));
  } catch (error) {
    return withNoStore(
      Response.json(
        { ok: false, error: error instanceof Error ? error.message : "Failed to load attempts." },
        { status: 500 }
      )
    );
  }
}
