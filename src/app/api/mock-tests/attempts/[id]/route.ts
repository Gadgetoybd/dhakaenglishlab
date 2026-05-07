import { cookies } from "next/headers";
import { ADMIN_SESSION_COOKIE, verifyAdminSessionToken } from "@/lib/admin-auth";
import {
  getMockTestAttemptById,
  getMockTestByIdOrSlug,
  reviewMockTestAttemptSection,
  saveMockTestAttemptAnswers,
  submitMockTestAttempt,
} from "@/lib/mock-test-repository";
import { STUDENT_SESSION_COOKIE, verifyStudentSessionToken } from "@/lib/student-auth";
import type { MockAttemptAnswer } from "@/lib/types";

export const runtime = "nodejs";

type RouteProps = {
  params: Promise<{ id: string }>;
};

function withNoStore(response: Response) {
  response.headers.set("Cache-Control", "no-store");
  return response;
}

async function getUserAccess() {
  const cookieStore = await cookies();
  const adminSession = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  const isAdmin = verifyAdminSessionToken(adminSession);
  const studentToken = cookieStore.get(STUDENT_SESSION_COOKIE)?.value;
  const studentSession = verifyStudentSessionToken(studentToken);
  if (!isAdmin && !studentSession) return null;
  return { admin: isAdmin, studentId: studentSession?.sid ?? null };
}

export async function GET(_: Request, { params }: RouteProps) {
  try {
    const access = await getUserAccess();
    if (!access) return withNoStore(Response.json({ ok: false, error: "Unauthorized." }, { status: 401 }));
    const { id } = await params;
    const attempt = await getMockTestAttemptById(id);
    if (!attempt) return withNoStore(Response.json({ ok: false, error: "Attempt not found." }, { status: 404 }));
    if (!access.admin && access.studentId !== attempt.studentId) {
      return withNoStore(Response.json({ ok: false, error: "Unauthorized." }, { status: 401 }));
    }
    const test = await getMockTestByIdOrSlug(attempt.testId);
    return withNoStore(Response.json({ ok: true, attempt, test }));
  } catch (error) {
    return withNoStore(
      Response.json(
        { ok: false, error: error instanceof Error ? error.message : "Failed to load attempt." },
        { status: 500 }
      )
    );
  }
}

export async function PATCH(request: Request, { params }: RouteProps) {
  try {
    const access = await getUserAccess();
    if (!access) {
      return withNoStore(Response.json({ ok: false, error: "Unauthorized." }, { status: 401 }));
    }
    const { id } = await params;
    const body = (await request.json()) as {
      answers?: MockAttemptAnswer[];
      finalize?: boolean;
      review?: {
        sectionId: string;
        reviewedScore: number;
        reviewedBand?: number;
        reviewNote?: string;
        reviewedBy?: string;
      };
    };
    if (body.review) {
      if (!access.admin) {
        return withNoStore(Response.json({ ok: false, error: "Unauthorized." }, { status: 401 }));
      }
      const reviewed = await reviewMockTestAttemptSection({
        attemptId: id,
        sectionId: body.review.sectionId,
        reviewedScore: Number(body.review.reviewedScore) || 0,
        reviewedBand:
          typeof body.review.reviewedBand === "number" ? Number(body.review.reviewedBand) : undefined,
        reviewNote: body.review.reviewNote || "",
        reviewedBy: body.review.reviewedBy || "Admin",
      });
      return withNoStore(Response.json({ ok: true, attempt: reviewed }));
    }

    if (!access.studentId) {
      return withNoStore(Response.json({ ok: false, error: "Unauthorized." }, { status: 401 }));
    }
    if (body.finalize) {
      const attempt = await submitMockTestAttempt({
        attemptId: id,
        studentId: access.studentId,
        answers: body.answers || [],
      });
      return withNoStore(Response.json({ ok: true, attempt }));
    }
    const attempt = await saveMockTestAttemptAnswers({
      attemptId: id,
      studentId: access.studentId,
      answers: body.answers || [],
    });
    return withNoStore(Response.json({ ok: true, attempt }));
  } catch (error) {
    return withNoStore(
      Response.json(
        { ok: false, error: error instanceof Error ? error.message : "Failed to update attempt." },
        { status: 500 }
      )
    );
  }
}
