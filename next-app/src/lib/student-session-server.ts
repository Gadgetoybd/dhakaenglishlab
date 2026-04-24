import { cookies } from "next/headers";
import { STUDENT_SESSION_COOKIE, verifyStudentSessionToken } from "@/lib/student-auth";

/** True when a valid (signed, unexpired) student session cookie is present. */
export async function isStudentSessionActive(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(STUDENT_SESSION_COOKIE)?.value;
  return verifyStudentSessionToken(token) !== null;
}
