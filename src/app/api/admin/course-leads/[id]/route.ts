import { cookies } from "next/headers";
import { ADMIN_SESSION_COOKIE, verifyAdminSessionToken } from "@/lib/admin-auth";
import { deleteCourseLead, updateCourseLead } from "@/lib/course-lead-repository";
import type { CourseLeadStatus } from "@/lib/types";

export const runtime = "nodejs";

const ALLOWED_STATUS: CourseLeadStatus[] = [
  "new",
  "contacted",
  "payment_submitted",
  "payment_verified",
  "converted",
  "closed",
];

function withNoStore(response: Response) {
  response.headers.set("Cache-Control", "no-store");
  return response;
}

async function ensureAdmin() {
  const cookieStore = await cookies();
  const session = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  return verifyAdminSessionToken(session);
}

function parseId(idRaw: string) {
  const id = Number(idRaw);
  if (!Number.isInteger(id) || id <= 0) return null;
  return id;
}

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, ctx: RouteContext) {
  try {
    if (!(await ensureAdmin())) {
      return withNoStore(Response.json({ ok: false, error: "Unauthorized." }, { status: 401 }));
    }
    const { id: idRaw } = await ctx.params;
    const id = parseId(idRaw);
    if (!id) {
      return withNoStore(Response.json({ ok: false, error: "Invalid lead id." }, { status: 400 }));
    }
    const body = (await request.json().catch(() => ({}))) as {
      status?: string;
      adminNote?: string;
      verifiedBy?: string;
      verificationNote?: string;
    };

    const patch: {
      status?: CourseLeadStatus;
      adminNote?: string | null;
      verifiedBy?: string | null;
      verificationNote?: string | null;
    } = {};
    if (typeof body.status === "string") {
      if (!ALLOWED_STATUS.includes(body.status as CourseLeadStatus)) {
        return withNoStore(
          Response.json({ ok: false, error: "Invalid status value." }, { status: 400 })
        );
      }
      patch.status = body.status as CourseLeadStatus;
    }
    if (typeof body.adminNote === "string") {
      patch.adminNote = body.adminNote;
    }
    if (typeof body.verifiedBy === "string") {
      patch.verifiedBy = body.verifiedBy;
    }
    if (typeof body.verificationNote === "string") {
      patch.verificationNote = body.verificationNote;
    }

    const lead = await updateCourseLead(id, patch);
    return withNoStore(Response.json({ ok: true, lead }));
  } catch (error) {
    return withNoStore(
      Response.json(
        { ok: false, error: error instanceof Error ? error.message : "Failed to update lead." },
        { status: 400 }
      )
    );
  }
}

export async function DELETE(_request: Request, ctx: RouteContext) {
  try {
    if (!(await ensureAdmin())) {
      return withNoStore(Response.json({ ok: false, error: "Unauthorized." }, { status: 401 }));
    }
    const { id: idRaw } = await ctx.params;
    const id = parseId(idRaw);
    if (!id) {
      return withNoStore(Response.json({ ok: false, error: "Invalid lead id." }, { status: 400 }));
    }
    await deleteCourseLead(id);
    return withNoStore(Response.json({ ok: true }));
  } catch (error) {
    return withNoStore(
      Response.json(
        { ok: false, error: error instanceof Error ? error.message : "Failed to delete lead." },
        { status: 400 }
      )
    );
  }
}
