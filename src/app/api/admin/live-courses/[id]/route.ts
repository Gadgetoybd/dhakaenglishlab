import { cookies } from "next/headers";
import { revalidateTag } from "next/cache";
import { ADMIN_SESSION_COOKIE, verifyAdminSessionToken } from "@/lib/admin-auth";
import { ADMIN_OVERVIEW_CACHE_TAG } from "@/lib/admin-sidebar-overview";
import {
  PUBLISHED_LIVE_COURSES_CACHE_TAG,
  deleteLiveCourse,
  updateLiveCourse,
} from "@/lib/live-course-repository";
import type { LiveCourseUpsertInput } from "@/lib/live-course-repository";

export const runtime = "nodejs";

function unauthorized() {
  return Response.json({ ok: false, error: "Unauthorized." }, { status: 401 });
}

type RouteContext = { params: Promise<{ id: string }> };

export async function PUT(request: Request, context: RouteContext) {
  try {
    const cookieStore = await cookies();
    if (!verifyAdminSessionToken(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)) {
      return unauthorized();
    }

    const id = Number((await context.params).id);
    if (!Number.isInteger(id) || id <= 0) {
      return Response.json({ ok: false, error: "Invalid id." }, { status: 400 });
    }

    const body = (await request.json()) as Partial<LiveCourseUpsertInput>;
    const patch: Partial<LiveCourseUpsertInput> = {};

    if (body.title !== undefined) {
      const t = body.title.trim();
      if (!t) return Response.json({ ok: false, error: "Title cannot be empty." }, { status: 400 });
      patch.title = t;
    }
    if (body.description !== undefined) patch.description = body.description;
    if (body.schedule_summary !== undefined) patch.schedule_summary = body.schedule_summary;
    if (body.meeting_link !== undefined) patch.meeting_link = body.meeting_link;
    if (body.price_bdt !== undefined) {
      const price = Number(body.price_bdt);
      if (!Number.isFinite(price) || price < 0) {
        return Response.json({ ok: false, error: "Invalid price." }, { status: 400 });
      }
      patch.price_bdt = price;
    }
    if (body.sort_order !== undefined) patch.sort_order = Number(body.sort_order);
    if (body.is_published !== undefined) patch.is_published = Boolean(body.is_published);
    if (body.accepting_admissions !== undefined) patch.accepting_admissions = Boolean(body.accepting_admissions);

    const course = await updateLiveCourse(id, patch);
    revalidateTag(PUBLISHED_LIVE_COURSES_CACHE_TAG, "max");
    revalidateTag(ADMIN_OVERVIEW_CACHE_TAG, "max");
    return Response.json({ ok: true, course }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return Response.json(
      { ok: false, error: error instanceof Error ? error.message : "Failed to update live course." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const cookieStore = await cookies();
    if (!verifyAdminSessionToken(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)) {
      return unauthorized();
    }

    const id = Number((await context.params).id);
    if (!Number.isInteger(id) || id <= 0) {
      return Response.json({ ok: false, error: "Invalid id." }, { status: 400 });
    }

    await deleteLiveCourse(id);
    revalidateTag(PUBLISHED_LIVE_COURSES_CACHE_TAG, "max");
    revalidateTag(ADMIN_OVERVIEW_CACHE_TAG, "max");
    return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return Response.json(
      { ok: false, error: error instanceof Error ? error.message : "Failed to delete live course." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
