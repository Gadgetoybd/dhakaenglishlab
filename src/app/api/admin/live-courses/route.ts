import { cookies } from "next/headers";
import { revalidateTag } from "next/cache";
import { ADMIN_SESSION_COOKIE, verifyAdminSessionToken } from "@/lib/admin-auth";
import { ADMIN_OVERVIEW_CACHE_TAG } from "@/lib/admin-sidebar-overview";
import {
  PUBLISHED_LIVE_COURSES_CACHE_TAG,
  createLiveCourse,
  listAllLiveCourses,
} from "@/lib/live-course-repository";
import type { LiveCourseUpsertInput } from "@/lib/live-course-repository";

export const runtime = "nodejs";

function unauthorized() {
  return Response.json({ ok: false, error: "Unauthorized." }, { status: 401 });
}

export async function GET() {
  try {
    const cookieStore = await cookies();
    if (!verifyAdminSessionToken(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)) {
      return unauthorized();
    }
    const courses = await listAllLiveCourses();
    return Response.json({ ok: true, courses }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return Response.json(
      { ok: false, error: error instanceof Error ? error.message : "Failed to load live courses." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}

export async function POST(request: Request) {
  try {
    const cookieStore = await cookies();
    if (!verifyAdminSessionToken(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)) {
      return unauthorized();
    }

    const body = (await request.json()) as Partial<LiveCourseUpsertInput>;
    const title = (body.title || "").trim();
    if (!title) {
      return Response.json({ ok: false, error: "Title is required." }, { status: 400 });
    }

    const price = Number(body.price_bdt);
    if (!Number.isFinite(price) || price < 0) {
      return Response.json({ ok: false, error: "Valid price (BDT) is required." }, { status: 400 });
    }

    const input: LiveCourseUpsertInput = {
      title,
      description: (body.description || "").trim(),
      schedule_summary: (body.schedule_summary || "").trim(),
      price_bdt: price,
      meeting_link: (body.meeting_link || "").trim(),
      sort_order: Number.isFinite(Number(body.sort_order)) ? Number(body.sort_order) : 0,
      is_published: Boolean(body.is_published),
      accepting_admissions: body.accepting_admissions !== false,
    };

    const course = await createLiveCourse(input);
    revalidateTag(PUBLISHED_LIVE_COURSES_CACHE_TAG, "max");
    revalidateTag(ADMIN_OVERVIEW_CACHE_TAG, "max");
    return Response.json({ ok: true, course }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return Response.json(
      { ok: false, error: error instanceof Error ? error.message : "Failed to create live course." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
