import { cookies } from "next/headers";
import { ADMIN_SESSION_COOKIE, verifyAdminSessionToken } from "@/lib/admin-auth";
import { isAllowedExplanationPdfUrl } from "@/lib/explanation-pdf-url";
import { isMockTestCategory } from "@/lib/mock-test-categories";
import {
  adminDeleteReadingTest,
  adminUpdateReadingTest,
  getReadingTestFullAdmin,
} from "@/lib/reading-repository";

export const runtime = "nodejs";

type RouteParams = { params: Promise<{ testId: string }> };

function unauthorized() {
  return Response.json({ ok: false, error: "You are not authorized to perform this action." }, { status: 401 });
}

export async function GET(_request: Request, { params }: RouteParams) {
  try {
    const cookieStore = await cookies();
    if (!verifyAdminSessionToken(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)) {
      return unauthorized();
    }

    const { testId } = await params;
    const full = await getReadingTestFullAdmin(testId);
    if (!full) {
      return Response.json({ ok: false, error: "The test could not be found." }, { status: 404 });
    }
    return Response.json({ ok: true, ...full }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return Response.json(
      { ok: false, error: error instanceof Error ? error.message : "Could not load the test." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}

export async function PUT(request: Request, { params }: RouteParams) {
  try {
    const cookieStore = await cookies();
    if (!verifyAdminSessionToken(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)) {
      return unauthorized();
    }

    const { testId } = await params;
    const body = (await request.json()) as {
      title?: string;
      slug?: string | null;
      is_published?: boolean;
      mock_category?: string;
      explanation_pdf_url?: string;
    };

    const patch: Parameters<typeof adminUpdateReadingTest>[1] = {};
    if (body.title !== undefined) patch.title = body.title;
    if (body.slug !== undefined) patch.slug = body.slug;
    if (body.is_published !== undefined) patch.is_published = body.is_published;
    if (body.mock_category !== undefined) {
      if (!isMockTestCategory(body.mock_category)) {
        return Response.json({ ok: false, error: "The selected test category is invalid." }, { status: 400 });
      }
      patch.mock_category = body.mock_category;
    }
    if (body.explanation_pdf_url !== undefined) {
      const url = body.explanation_pdf_url.trim();
      if (url && !isAllowedExplanationPdfUrl(url)) {
        return Response.json(
          { ok: false, error: "Explanation PDF must be uploaded from this admin panel (/reading-tests/…)." },
          { status: 400 }
        );
      }
      patch.explanation_pdf_url = url;
    }

    if (Object.keys(patch).length === 0) {
      return Response.json({ ok: false, error: "Please provide at least one field to update." }, { status: 400 });
    }

    await adminUpdateReadingTest(testId, patch);
    return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return Response.json(
      { ok: false, error: error instanceof Error ? error.message : "Could not update the test." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}

export async function DELETE(_request: Request, { params }: RouteParams) {
  try {
    const cookieStore = await cookies();
    if (!verifyAdminSessionToken(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)) {
      return unauthorized();
    }

    const { testId } = await params;
    await adminDeleteReadingTest(testId);
    return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return Response.json(
      { ok: false, error: error instanceof Error ? error.message : "Could not delete the test." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
