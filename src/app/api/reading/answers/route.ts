import { isQuestionInPublishedTest, upsertReadingUserAnswer } from "@/lib/reading-repository";
import { getStudentIdFromCookie } from "@/lib/student-session-server";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      question_id?: string;
      answer?: string;
      guest_session_id?: string;
    };

    const questionId = (body.question_id || "").trim();
    if (!questionId) {
      return Response.json({ ok: false, error: "Please provide a valid question ID." }, { status: 400 });
    }

    const userId = await getStudentIdFromCookie();
    const guestSessionId = userId ? null : (body.guest_session_id || "").trim() || null;

    if (userId == null && !guestSessionId) {
      return Response.json(
        { ok: false, error: "A guest session ID is required when you are not logged in." },
        { status: 400 }
      );
    }

    const allowed = await isQuestionInPublishedTest(questionId);
    if (!allowed) {
      return Response.json({ ok: false, error: "The question could not be found." }, { status: 404 });
    }

    await upsertReadingUserAnswer({
      questionId,
      answer: String(body.answer ?? ""),
      userId,
      guestSessionId,
    });

    return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return Response.json(
      { ok: false, error: error instanceof Error ? error.message : "Could not save the answer." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
