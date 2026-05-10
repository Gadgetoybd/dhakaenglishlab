import { cookies } from "next/headers";
import { ADMIN_SESSION_COOKIE, verifyAdminSessionToken } from "@/lib/admin-auth";
import { isMockTestCategory } from "@/lib/mock-test-categories";
import { adminCreateReadingTest, listAllReadingTestsAdmin } from "@/lib/reading-repository";

export const runtime = "nodejs";

function unauthorized() {
  return Response.json({ ok: false, error: "You are not authorized to perform this action." }, { status: 401 });
}

export async function GET(request: Request) {
  try {
    const cookieStore = await cookies();
    if (!verifyAdminSessionToken(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)) {
      return unauthorized();
    }
    const categoryParam = new URL(request.url).searchParams.get("category");
    const category = categoryParam && isMockTestCategory(categoryParam) ? categoryParam : null;
    const tests = await listAllReadingTestsAdmin(category ?? undefined);
    return Response.json({ ok: true, tests }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return Response.json(
      { ok: false, error: error instanceof Error ? error.message : "Could not load tests." },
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

    const body = (await request.json()) as {
      title?: string;
      slug?: string | null;
      is_published?: boolean;
      mock_category?: string;
    };
    const title = (body.title || "").trim();
    if (!title) {
      return Response.json({ ok: false, error: "Please provide a test title." }, { status: 400 });
    }
    const mock_category =
      body.mock_category && isMockTestCategory(body.mock_category) ? body.mock_category : undefined;

    const test = await adminCreateReadingTest({
      title,
      slug: body.slug,
      is_published: body.is_published,
      mock_category,
    });
    return Response.json({ ok: true, test }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return Response.json(
      { ok: false, error: error instanceof Error ? error.message : "Could not create the test." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
