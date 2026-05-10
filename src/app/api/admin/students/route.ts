import { cookies } from "next/headers";
import { revalidateTag } from "next/cache";
import { ADMIN_SESSION_COOKIE, verifyAdminSessionToken } from "@/lib/admin-auth";
import { ADMIN_OVERVIEW_CACHE_TAG } from "@/lib/admin-sidebar-overview";
import { deleteStudentRegistration, listStudentRegistrations } from "@/lib/student-repository";

export const runtime = "nodejs";

function withNoStore(response: Response) {
  response.headers.set("Cache-Control", "no-store");
  return response;
}

export async function GET() {
  try {
    const cookieStore = await cookies();
    const session = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
    if (!verifyAdminSessionToken(session)) {
      return withNoStore(Response.json({ ok: false, error: "Unauthorized." }, { status: 401 }));
    }

    const students = await listStudentRegistrations();
    return withNoStore(Response.json({ ok: true, students }));
  } catch (error) {
    return withNoStore(
      Response.json(
        { ok: false, error: error instanceof Error ? error.message : "Failed to load students." },
        { status: 500 }
      )
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const cookieStore = await cookies();
    const session = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
    if (!verifyAdminSessionToken(session)) {
      return withNoStore(Response.json({ ok: false, error: "Unauthorized." }, { status: 401 }));
    }

    const body = (await request.json()) as { id?: number };
    const id = Number(body?.id);
    if (!Number.isInteger(id) || id <= 0) {
      return withNoStore(
        Response.json({ ok: false, error: "A valid student id is required." }, { status: 400 })
      );
    }

    await deleteStudentRegistration(id);
    revalidateTag(ADMIN_OVERVIEW_CACHE_TAG, "max");
    return withNoStore(Response.json({ ok: true }));
  } catch (error) {
    return withNoStore(
      Response.json(
        { ok: false, error: error instanceof Error ? error.message : "Failed to delete student." },
        { status: 500 }
      )
    );
  }
}
