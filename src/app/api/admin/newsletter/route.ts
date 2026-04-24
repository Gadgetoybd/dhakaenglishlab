import { cookies } from "next/headers";
import { ADMIN_SESSION_COOKIE, verifyAdminSessionToken } from "@/lib/admin-auth";
import { listNewsletterSubscriptions } from "@/lib/newsletter-repository";

export const runtime = "nodejs";

function withNoStore(response: Response) {
  response.headers.set("Cache-Control", "no-store");
  return response;
}

export async function GET() {
  try {
    const cookieStore = await cookies();
    const session = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
    if (!verifyAdminSessionToken(session)) {
      return withNoStore(Response.json({ ok: false, error: "Unauthorized." }, { status: 401 }));
    }

    const subscriptions = await listNewsletterSubscriptions();
    return withNoStore(Response.json({ ok: true, subscriptions }));
  } catch (error) {
    return withNoStore(
      Response.json(
        { ok: false, error: error instanceof Error ? error.message : "Failed to load newsletter subscriptions." },
        { status: 500 }
      )
    );
  }
}
