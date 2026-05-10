import { buildReadingReview, getReadingTestMetaByIdOrSlug } from "@/lib/reading-repository";

export const runtime = "nodejs";

type RouteParams = { params: Promise<{ testId: string }> };

export async function POST(request: Request, { params }: RouteParams) {
  try {
    const { testId } = await params;
    const meta = await getReadingTestMetaByIdOrSlug(testId);
    if (!meta || !meta.is_published) {
      return Response.json({ ok: false, error: "The test could not be found." }, { status: 404 });
    }

    const body = (await request.json()) as { answers?: Record<string, string> };
    const answers = body.answers && typeof body.answers === "object" ? body.answers : {};

    const review = await buildReadingReview({ testId: meta.id, answers });
    const correctCount = review.filter((r) => r.is_correct).length;

    return Response.json(
      {
        ok: true,
        review,
        correctCount,
        total: review.length,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return Response.json(
      { ok: false, error: error instanceof Error ? error.message : "Could not generate the review." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
