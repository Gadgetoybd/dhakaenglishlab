import { cookies } from "next/headers";
import { ADMIN_SESSION_COOKIE, verifyAdminSessionToken } from "@/lib/admin-auth";
import { getSiteContent } from "@/lib/content-repository";
import { sendSmtpTestEmail } from "@/lib/student-email";
import type { SmtpSettings } from "@/lib/types";

export const runtime = "nodejs";

function withNoStore(response: Response) {
  response.headers.set("Cache-Control", "no-store");
  return response;
}

export async function POST(request: Request) {
  try {
    const cookieStore = await cookies();
    const session = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
    if (!verifyAdminSessionToken(session)) {
      return withNoStore(Response.json({ ok: false, error: "Unauthorized." }, { status: 401 }));
    }

    const body = (await request.json()) as { to?: string; smtpSettings?: SmtpSettings };
    const to = body.to?.trim();
    if (!to) {
      return withNoStore(
        Response.json({ ok: false, error: "Missing recipient email." }, { status: 400 })
      );
    }

    const content = await getSiteContent();
    await sendSmtpTestEmail({
      to,
      smtpSettings: body.smtpSettings || content.smtp,
    });

    return withNoStore(Response.json({ ok: true }));
  } catch (error) {
    return withNoStore(
      Response.json(
        { ok: false, error: error instanceof Error ? error.message : "Failed to send test email." },
        { status: 400 }
      )
    );
  }
}
