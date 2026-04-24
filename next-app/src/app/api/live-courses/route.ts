import { listPublishedLiveCourses } from "@/lib/live-course-repository";

export const runtime = "nodejs";

export async function GET() {
  try {
    const courses = await listPublishedLiveCourses();
    const res = Response.json({ ok: true, courses });
    res.headers.set("Cache-Control", "public, max-age=60, s-maxage=120");
    return res;
  } catch (error) {
    return Response.json(
      { ok: false, error: error instanceof Error ? error.message : "Failed to load live courses." },
      { status: 500 }
    );
  }
}
