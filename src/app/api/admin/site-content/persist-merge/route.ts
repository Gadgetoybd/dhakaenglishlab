import { cookies } from "next/headers";
import { revalidateTag } from "next/cache";
import { ADMIN_SESSION_COOKIE, verifyAdminSessionToken } from "@/lib/admin-auth";
import { ADMIN_OVERVIEW_CACHE_TAG } from "@/lib/admin-sidebar-overview";
import { getSiteContent, saveSiteContent, SITE_CONTENT_CACHE_TAG } from "@/lib/content-repository";

export const runtime = "nodejs";

/**
 * Re-saves merged site content (defaults + DB) to `site_content` so new default fields
 * are persisted without losing existing keys. Admin only.
 */
export async function POST() {
  try {
    const cookieStore = await cookies();
    const session = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
    if (!verifyAdminSessionToken(session)) {
      return Response.json({ ok: false, error: "Unauthorized." }, { status: 401 });
    }

    const merged = await getSiteContent();
    await saveSiteContent(merged);
    revalidateTag(SITE_CONTENT_CACHE_TAG, "max");
    revalidateTag(ADMIN_OVERVIEW_CACHE_TAG, "max");
    return Response.json({ ok: true });
  } catch (error) {
    return Response.json(
      { ok: false, error: error instanceof Error ? error.message : "Unknown error." },
      { status: 500 }
    );
  }
}
