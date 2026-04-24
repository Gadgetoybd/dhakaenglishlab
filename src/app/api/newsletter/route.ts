import { NextResponse } from "next/server";
import { createNewsletterSubscription } from "@/lib/newsletter-repository";

export const runtime = "nodejs";

function withNoStore(response: NextResponse) {
  response.headers.set("Cache-Control", "no-store");
  return response;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { email?: string };
    const subscription = await createNewsletterSubscription(body.email || "");
    return withNoStore(NextResponse.json({ ok: true, subscription }));
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to subscribe email.";
    const status = message === "This email is already subscribed." ? 409 : 400;
    return withNoStore(NextResponse.json({ ok: false, error: message }, { status }));
  }
}
