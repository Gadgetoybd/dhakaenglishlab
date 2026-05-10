import { cookies } from "next/headers";
import { ADMIN_SESSION_COOKIE, verifyAdminSessionToken } from "@/lib/admin-auth";
import { adminDeletePassage, adminUpdatePassage } from "@/lib/reading-repository";

export const runtime = "nodejs";

type RouteParams = { params: Promise<{ passageId: string }> };

function unauthorized() {
  return Response.json({ ok: false, error: "You are not authorized to perform this action." }, { status: 401 });
}

export async function PUT(request: Request, { params }: RouteParams) {
  try {
    const cookieStore = await cookies();
    if (!verifyAdminSessionToken(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)) {
      return unauthorized();
    }

    const { passageId } = await params;
    const body = (await request.json()) as {
      title?: string;
      passage_text?: string;
      passage_image?: string | null;
      order_no?: number;
    };

    const patch: Parameters<typeof adminUpdatePassage>[1] = {};
    if (body.title !== undefined) patch.title = body.title;
    if (body.passage_text !== undefined) patch.passage_text = body.passage_text;
    if (body.passage_image !== undefined) patch.passage_image = body.passage_image;
    if (body.order_no !== undefined) patch.order_no = body.order_no;

    if (Object.keys(patch).length === 0) {
      return Response.json({ ok: false, error: "Please provide at least one field to update." }, { status: 400 });
    }

    await adminUpdatePassage(passageId, patch);
    return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return Response.json(
      { ok: false, error: error instanceof Error ? error.message : "Could not update the passage." },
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

    const { passageId } = await params;
    await adminDeletePassage(passageId);
    return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return Response.json(
      { ok: false, error: error instanceof Error ? error.message : "Could not delete the passage." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
