import { clearSavedAnswersForPublishedTest } from "@/lib/reading-repository";
import { getStudentIdFromCookie } from "@/lib/student-session-server";

export const runtime = "nodejs";

type RouteParams = { params: Promise<{ testId: string }> };

export async function POST(request: Request, { params }: RouteParams) {
  try {
    const { testId } = await params;
    const userId = await getStudentIdFromCookie();
    const body = (await request.json().catch(() => ({}))) as { guest_session_id?: string };
    const guestSessionId = userId != null ? null : (body.guest_session_id || "").trim() || null;

    if (userId == null && !guestSessionId) {
      return Response.json(
        { ok: false, error: "Sign in or use a guest session to reset answers." },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      );
    }

    await clearSavedAnswersForPublishedTest({
      testId,
      userId,
      guestSessionId: userId != null ? null : guestSessionId,
    });

    return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return Response.json(
      { ok: false, error: error instanceof Error ? error.message : "Could not reset answers." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
