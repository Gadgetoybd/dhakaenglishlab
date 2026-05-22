import { recordStudentMockSubmission } from "@/lib/reading-repository";
import { getStudentIdFromCookie } from "@/lib/student-session-server";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const userId = await getStudentIdFromCookie();
    if (userId == null) {
      return Response.json({ ok: false, error: "Sign in required." }, { status: 401, headers: { "Cache-Control": "no-store" } });
    }

    const body = (await request.json()) as {
      test_id?: string;
      correct_count?: number;
      total?: number;
      time_taken_seconds?: number;
    };
    const testId = (body.test_id || "").trim();
    if (!testId) {
      return Response.json({ ok: false, error: "Missing test id." }, { status: 400, headers: { "Cache-Control": "no-store" } });
    }

    const correctCount = Number(body.correct_count);
    const total = Number(body.total);
    if (!Number.isInteger(correctCount) || !Number.isInteger(total)) {
      return Response.json({ ok: false, error: "Invalid score." }, { status: 400, headers: { "Cache-Control": "no-store" } });
    }

    const timeTakenSeconds =
      body.time_taken_seconds != null && Number.isFinite(Number(body.time_taken_seconds))
        ? Number(body.time_taken_seconds)
        : null;

    await recordStudentMockSubmission({
      userId,
      testId,
      correctCount,
      total,
      timeTakenSeconds,
    });

    return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return Response.json(
      { ok: false, error: error instanceof Error ? error.message : "Could not save result." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
