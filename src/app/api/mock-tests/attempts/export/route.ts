import { cookies } from "next/headers";
import { ADMIN_SESSION_COOKIE, verifyAdminSessionToken } from "@/lib/admin-auth";
import { listAllMockTestAttempts } from "@/lib/mock-test-repository";

export const runtime = "nodejs";

function escapeCsv(value: string | number | null | undefined) {
  const raw = String(value ?? "");
  if (raw.includes(",") || raw.includes('"') || raw.includes("\n")) {
    return `"${raw.replace(/"/g, '""')}"`;
  }
  return raw;
}

export async function GET() {
  const cookieStore = await cookies();
  const adminToken = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  if (!verifyAdminSessionToken(adminToken)) {
    return Response.json({ ok: false, error: "Unauthorized." }, { status: 401 });
  }

  const attempts = await listAllMockTestAttempts();
  const rows = [
    [
      "attempt_id",
      "test_id",
      "student_id",
      "status",
      "started_at",
      "submitted_at",
      "total_earned_marks",
      "total_marks",
      "pending_manual_review",
    ],
    ...attempts.map((attempt) => [
      attempt.id,
      attempt.testId,
      String(attempt.studentId),
      attempt.status,
      attempt.startedAt,
      attempt.submittedAt || "",
      String(attempt.totalEarnedMarks ?? 0),
      String(attempt.totalMarks ?? 0),
      attempt.sectionResults?.some((section) => section.reviewStatus === "pending_review") ? "yes" : "no",
    ]),
  ];
  const csv = rows.map((row) => row.map((col) => escapeCsv(col)).join(",")).join("\n");
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="mock-test-attempts.csv"',
      "Cache-Control": "no-store",
    },
  });
}
