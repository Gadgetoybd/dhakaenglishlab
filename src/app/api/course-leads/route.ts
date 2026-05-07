import { NextResponse } from "next/server";
import { createCourseLead } from "@/lib/course-lead-repository";

export const runtime = "nodejs";

function withNoStore(response: NextResponse) {
  response.headers.set("Cache-Control", "no-store");
  return response;
}

type Body = {
  source?: string;
  fullName?: string;
  phone?: string;
  email?: string;
  currentLevel?: string;
  targetBand?: string;
  reason?: string;
  message?: string;
  paymentMethod?: string | null;
  senderNumber?: string | null;
  transactionId?: string | null;
  paidAmount?: number | string | null;
};

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Body;
    const lead = await createCourseLead({
      source: body.source || "ielts_reading",
      fullName: body.fullName || "",
      phone: body.phone || "",
      email: body.email || null,
      currentLevel: body.currentLevel || null,
      targetBand: body.targetBand || null,
      reason: body.reason || null,
      message: body.message || null,
      paymentMethod: body.paymentMethod ?? null,
      senderNumber: body.senderNumber ?? null,
      transactionId: body.transactionId ?? null,
      paidAmount: body.paidAmount ?? null,
    });
    return withNoStore(
      NextResponse.json({ ok: true, leadId: lead.id }, { status: 201 })
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to submit form.";
    return withNoStore(NextResponse.json({ ok: false, error: message }, { status: 400 }));
  }
}
