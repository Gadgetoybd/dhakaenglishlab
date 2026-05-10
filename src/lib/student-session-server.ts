import { cookies } from "next/headers";
import { STUDENT_SESSION_COOKIE, verifyStudentSessionToken } from "@/lib/student-auth";

/** True when a valid (signed, unexpired) student session cookie is present. */
export async function isStudentSessionActive(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(STUDENT_SESSION_COOKIE)?.value;
  return verifyStudentSessionToken(token) !== null;
}

/** Student numeric id from the session cookie, or null when logged out / invalid. */
export async function getStudentIdFromCookie(): Promise<number | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(STUDENT_SESSION_COOKIE)?.value;
  const payload = verifyStudentSessionToken(token);
  return payload?.sid ?? null;
}
