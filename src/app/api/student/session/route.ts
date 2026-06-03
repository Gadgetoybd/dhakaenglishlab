import { isStudentSessionActive } from "@/lib/student-session-server";

export const runtime = "nodejs";

export async function GET() {
  const loggedIn = await isStudentSessionActive();
  return Response.json(
    { loggedIn },
    {
      headers: {
        "Cache-Control": "private, no-store",
      },
    }
  );
}
