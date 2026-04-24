import { cookies } from "next/headers";
import { ADMIN_SESSION_COOKIE, verifyAdminSessionToken } from "@/lib/admin-auth";
import { listStudentRegistrations } from "@/lib/student-repository";

export const runtime = "nodejs";

function escapeCsvValue(value: string) {
  const escaped = value.replace(/"/g, '""');
  return `"${escaped}"`;
}

export async function GET() {
  try {
    const cookieStore = await cookies();
    const session = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
    if (!verifyAdminSessionToken(session)) {
      return Response.json({ ok: false, error: "Unauthorized." }, { status: 401 });
    }

    const students = await listStudentRegistrations();
    const header = ["id", "full_name", "email", "created_at", "last_login_at"];
    const rows = students.map((student) =>
      [
        String(student.id),
        student.full_name,
        student.email,
        student.created_at,
        student.last_login_at || "",
      ]
        .map(escapeCsvValue)
        .join(",")
    );

    const csv = [header.map(escapeCsvValue).join(","), ...rows].join("\n");
    const filename = `student-registrations-${new Date().toISOString().slice(0, 10)}.csv`;

    return new Response(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return Response.json(
      { ok: false, error: error instanceof Error ? error.message : "Failed to export CSV." },
      { status: 500 }
    );
  }
}
