import { cookies } from "next/headers";
import { ADMIN_SESSION_COOKIE, verifyAdminSessionToken } from "@/lib/admin-auth";
import { listNewsletterSubscriptions } from "@/lib/newsletter-repository";

export const runtime = "nodejs";

function escapeCsvValue(value: string) {
  const escaped = value.replace(/"/g, '""');
  return `"${escaped}"`;
}

export async function GET() {
  try {
    const cookieStore = await cookies();
    const session = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
    if (!verifyAdminSessionToken(session)) {
      return Response.json({ ok: false, error: "Unauthorized." }, { status: 401 });
    }

    const subscriptions = await listNewsletterSubscriptions();
    const header = ["id", "email", "created_at"];
    const rows = subscriptions.map((item) =>
      [String(item.id), item.email, item.created_at].map(escapeCsvValue).join(",")
    );

    const csv = [header.map(escapeCsvValue).join(","), ...rows].join("\n");
    const filename = `newsletter-subscribers-${new Date().toISOString().slice(0, 10)}.csv`;

    return new Response(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return Response.json(
      { ok: false, error: error instanceof Error ? error.message : "Failed to export CSV." },
      { status: 500 }
    );
  }
}
