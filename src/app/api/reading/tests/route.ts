import { isMockTestCategory } from "@/lib/mock-test-categories";
import { listPublishedReadingTests } from "@/lib/reading-repository";

export const runtime = "nodejs";

function looksLikeMissingReadingTables(message: string) {
  return /reading_tests|does not exist|schema cache|42P01|could not find the table/i.test(message);
}

export async function GET(request: Request) {
  try {
    const categoryParam = new URL(request.url).searchParams.get("category");
    const category = categoryParam && isMockTestCategory(categoryParam) ? categoryParam : null;
    const tests = await listPublishedReadingTests(category ?? undefined);
    return Response.json(
      { ok: true, tests },
      {
        headers: {
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
        },
      }
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to load reading tests.";
    if (looksLikeMissingReadingTables(message)) {
      return Response.json(
        {
          ok: true,
          tests: [],
          notice:
            "Practice tests are not available yet. We’re still connecting the question bank — please check back soon.",
          setupHint:
            "Reading tables are missing on Supabase. From the dhakaenglishlab folder run: npm run db:apply (or paste supabase/apply-on-dashboard.sql in the SQL editor). Then publish a test in Admin → Mock Test → Reading.",
        },
        { headers: { "Cache-Control": "no-store" } }
      );
    }
    return Response.json(
      { ok: false, error: message },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
