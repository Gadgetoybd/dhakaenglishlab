import { cookies } from "next/headers";
import { revalidateTag } from "next/cache";
import { ADMIN_SESSION_COOKIE, verifyAdminSessionToken } from "@/lib/admin-auth";
import { ADMIN_OVERVIEW_CACHE_TAG } from "@/lib/admin-sidebar-overview";
import { SITE_CONTENT_CACHE_TAG, saveSiteContent, getSiteContent } from "@/lib/content-repository";
import type { SiteContent } from "@/lib/types";

export const runtime = "nodejs";

export async function GET() {
  try {
    const content = await getSiteContent();
    return Response.json({ ok: true, content });
  } catch (error) {
    return Response.json(
      { ok: false, error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  try {
    const cookieStore = await cookies();
    const session = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
    if (!verifyAdminSessionToken(session)) {
      return Response.json({ ok: false, error: "Unauthorized." }, { status: 401 });
    }

    const body = (await request.json()) as { content?: SiteContent };
    if (!body.content) {
      return Response.json(
        { ok: false, error: "Missing content payload." },
        { status: 400 }
      );
    }

    const saved = await saveSiteContent(body.content);
    revalidateTag(SITE_CONTENT_CACHE_TAG, "max");
    revalidateTag(ADMIN_OVERVIEW_CACHE_TAG, "max");
    return Response.json({ ok: true, content: saved });
  } catch (error) {
    return Response.json(
      { ok: false, error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}
