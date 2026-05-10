import { cookies } from "next/headers";
import { ADMIN_SESSION_COOKIE, verifyAdminSessionToken } from "@/lib/admin-auth";
import { READING_QUESTION_TYPES, type ReadingQuestionType } from "@/lib/reading-db-types";
import { adminCreateQuestion } from "@/lib/reading-repository";

export const runtime = "nodejs";

function unauthorized() {
  return Response.json({ ok: false, error: "You are not authorized to perform this action." }, { status: 401 });
}

function isQuestionType(value: unknown): value is ReadingQuestionType {
  return typeof value === "string" && (READING_QUESTION_TYPES as string[]).includes(value);
}

export async function POST(request: Request) {
  try {
    const cookieStore = await cookies();
    if (!verifyAdminSessionToken(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)) {
      return unauthorized();
    }

    const body = (await request.json()) as {
      passage_id?: string;
      question_no?: number;
      question_type?: string;
      question_text?: string;
      options?: unknown;
      correct_answer?: string;
      explanation?: string;
      order_no?: number;
      question_group_id?: string | null;
    };

    const passageId = (body.passage_id || "").trim();
    if (!passageId) {
      return Response.json({ ok: false, error: "Please provide a valid passage ID." }, { status: 400 });
    }
    if (!isQuestionType(body.question_type)) {
      return Response.json({ ok: false, error: "The selected question type is invalid." }, { status: 400 });
    }

    const qNo = Number(body.question_no);
    if (!Number.isInteger(qNo) || qNo < 1) {
      return Response.json({ ok: false, error: "Question number must be a positive integer." }, { status: 400 });
    }

    let questionGroupId: string | null | undefined;
    if (body.question_group_id !== undefined) {
      const raw = body.question_group_id;
      questionGroupId = typeof raw === "string" && raw.trim() ? raw.trim() : null;
    }

    const question = await adminCreateQuestion({
      passage_id: passageId,
      question_no: qNo,
      question_type: body.question_type,
      question_text: (body.question_text ?? "").trim(),
      options: body.options,
      correct_answer: (body.correct_answer ?? "").trim(),
      explanation: (body.explanation ?? "").trim(),
      order_no: Number.isFinite(Number(body.order_no)) ? Number(body.order_no) : 0,
      ...(questionGroupId !== undefined ? { question_group_id: questionGroupId } : {}),
    });

    return Response.json({ ok: true, question }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return Response.json(
      { ok: false, error: error instanceof Error ? error.message : "Could not create the question." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
