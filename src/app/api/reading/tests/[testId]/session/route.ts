import {
  getPublishedReadingSession,
  getSavedAnswersMap,
} from "@/lib/reading-repository";
import { getStudentIdFromCookie } from "@/lib/student-session-server";

export const runtime = "nodejs";

type RouteParams = { params: Promise<{ testId: string }> };

export async function GET(request: Request, { params }: RouteParams) {
  try {
    const { testId } = await params;
    const session = await getPublishedReadingSession(testId);
    if (!session) {
      return Response.json({ ok: false, error: "The test could not be found." }, { status: 404 });
    }

    const url = new URL(request.url);
    const guest = url.searchParams.get("guest")?.trim() || null;
    const userId = await getStudentIdFromCookie();

    const savedAnswers = await getSavedAnswersMap({
      testId: session.test.id,
      userId,
      guestSessionId: userId ? null : guest,
    });

    return Response.json(
      { ok: true, ...session, savedAnswers },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return Response.json(
      { ok: false, error: error instanceof Error ? error.message : "Could not load the test session." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
