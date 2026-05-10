import { cookies } from "next/headers";
import { ADMIN_SESSION_COOKIE, verifyAdminSessionToken } from "@/lib/admin-auth";
import { READING_QUESTION_TYPES, type ReadingQuestionType } from "@/lib/reading-db-types";
import { adminDeleteQuestion, adminUpdateQuestion } from "@/lib/reading-repository";

export const runtime = "nodejs";

type RouteParams = { params: Promise<{ questionId: string }> };

function unauthorized() {
  return Response.json({ ok: false, error: "You are not authorized to perform this action." }, { status: 401 });
}

function isQuestionType(value: unknown): value is ReadingQuestionType {
  return typeof value === "string" && (READING_QUESTION_TYPES as string[]).includes(value);
}

export async function PUT(request: Request, { params }: RouteParams) {
  try {
    const cookieStore = await cookies();
    if (!verifyAdminSessionToken(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)) {
      return unauthorized();
    }

    const { questionId } = await params;
    const body = (await request.json()) as {
      question_no?: number;
      question_type?: string;
      question_text?: string;
      options?: unknown;
      correct_answer?: string;
      explanation?: string;
      order_no?: number;
      question_group_id?: string | null;
    };

    const patch: Parameters<typeof adminUpdateQuestion>[1] = {};
    if (body.question_no !== undefined) {
      if (!Number.isInteger(body.question_no) || body.question_no < 1) {
        return Response.json({ ok: false, error: "Question number must be a positive integer." }, { status: 400 });
      }
      patch.question_no = body.question_no;
    }
    if (body.question_type !== undefined) {
      if (!isQuestionType(body.question_type)) {
        return Response.json({ ok: false, error: "The selected question type is invalid." }, { status: 400 });
      }
      patch.question_type = body.question_type;
    }
    if (body.question_text !== undefined) patch.question_text = body.question_text.trim();
    if (body.options !== undefined) patch.options = body.options;
    if (body.correct_answer !== undefined) patch.correct_answer = body.correct_answer.trim();
    if (body.explanation !== undefined) patch.explanation = body.explanation.trim();
    if (body.order_no !== undefined) patch.order_no = body.order_no;
    if (body.question_group_id !== undefined) {
      const raw = body.question_group_id;
      patch.question_group_id = typeof raw === "string" && raw.trim() ? raw.trim() : null;
    }

    if (Object.keys(patch).length === 0) {
      return Response.json({ ok: false, error: "Please provide at least one field to update." }, { status: 400 });
    }

    await adminUpdateQuestion(questionId, patch);
    return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return Response.json(
      { ok: false, error: error instanceof Error ? error.message : "Could not update the question." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}

export async function DELETE(_request: Request, { params }: RouteParams) {
  try {
    const cookieStore = await cookies();
    if (!verifyAdminSessionToken(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)) {
      return unauthorized();
    }

    const { questionId } = await params;
    await adminDeleteQuestion(questionId);
    return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return Response.json(
      { ok: false, error: error instanceof Error ? error.message : "Could not delete the question." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
