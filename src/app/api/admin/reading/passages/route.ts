import { cookies } from "next/headers";
import { ADMIN_SESSION_COOKIE, verifyAdminSessionToken } from "@/lib/admin-auth";
import { adminCreatePassage } from "@/lib/reading-repository";

export const runtime = "nodejs";

function unauthorized() {
  return Response.json({ ok: false, error: "You are not authorized to perform this action." }, { status: 401 });
}

export async function POST(request: Request) {
  try {
    const cookieStore = await cookies();
    if (!verifyAdminSessionToken(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)) {
      return unauthorized();
    }

    const body = (await request.json()) as {
      test_id?: string;
      title?: string;
      passage_text?: string;
      passage_image?: string | null;
      order_no?: number;
    };

    const testId = (body.test_id || "").trim();
    if (!testId) {
      return Response.json({ ok: false, error: "Please provide a valid test ID." }, { status: 400 });
    }

    const passage = await adminCreatePassage({
      test_id: testId,
      title: (body.title ?? "").trim(),
      passage_text: body.passage_text ?? "",
      passage_image: body.passage_image ?? null,
      order_no: Number.isFinite(Number(body.order_no)) ? Number(body.order_no) : 0,
    });

    return Response.json({ ok: true, passage }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return Response.json(
      { ok: false, error: error instanceof Error ? error.message : "Could not create the passage." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
