import {
  createAdmission,
  getAdmissionById,
  listAdmissions,
  updateAdmissionStatus,
} from "@/lib/admission-repository";
import { ADMIN_OVERVIEW_CACHE_TAG } from "@/lib/admin-sidebar-overview";
import { getLiveCourseById } from "@/lib/live-course-repository";
import { cookies } from "next/headers";
import { revalidateTag } from "next/cache";
import { ADMIN_SESSION_COOKIE, verifyAdminSessionToken } from "@/lib/admin-auth";
import type { AdmissionStatus, PaymentMethod } from "@/lib/types";

export const runtime = "nodejs";

const PAYMENT_METHODS: PaymentMethod[] = ["bkash", "nagad", "upay", "rocket"];
const ADMISSION_STATUSES: AdmissionStatus[] = [
  "payment_submitted",
  "payment_verified",
  "admission_confirmed",
  "rejected",
];

function isPaymentMethod(value: string): value is PaymentMethod {
  return PAYMENT_METHODS.includes(value as PaymentMethod);
}

function isAdmissionStatus(value: string): value is AdmissionStatus {
  return ADMISSION_STATUSES.includes(value as AdmissionStatus);
}

export async function GET() {
  try {
    const cookieStore = await cookies();
    const session = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
    if (!verifyAdminSessionToken(session)) {
      return Response.json({ ok: false, error: "Unauthorized." }, { status: 401 });
    }

    const admissions = await listAdmissions();
    return Response.json({ ok: true, admissions });
  } catch (error) {
    return Response.json(
      { ok: false, error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      studentName?: string;
      email?: string;
      phone?: string;
      courseName?: string;
      paymentMethod?: string;
      senderNumber?: string;
      transactionId?: string;
      paidAmount?: number;
      note?: string;
      liveCourseId?: number | null | string;
    };

    if (!body.studentName?.trim() || !body.email?.trim() || !body.phone?.trim()) {
      return Response.json(
        { ok: false, error: "Name, email and phone are required." },
        { status: 400 }
      );
    }

    const liveCourseIdRaw = body.liveCourseId;
    const parsedLiveId = Number(liveCourseIdRaw);
    const liveCourseId =
      liveCourseIdRaw == null ||
      liveCourseIdRaw === "" ||
      !Number.isFinite(parsedLiveId) ||
      !Number.isInteger(parsedLiveId) ||
      parsedLiveId <= 0
        ? null
        : parsedLiveId;

    let courseName = body.courseName?.trim() || "";

    if (liveCourseId) {
      const liveCourse = await getLiveCourseById(liveCourseId);
      if (!liveCourse || !liveCourse.is_published || !liveCourse.accepting_admissions) {
        return Response.json(
          { ok: false, error: "That live course is not open for admission right now." },
          { status: 400 }
        );
      }
      courseName = `[Live] ${liveCourse.title}`;
    }

    if (!courseName || !body.paymentMethod || !isPaymentMethod(body.paymentMethod)) {
      return Response.json(
        { ok: false, error: "Valid course and payment method are required." },
        { status: 400 }
      );
    }

    if (!body.senderNumber?.trim() || !body.transactionId?.trim()) {
      return Response.json(
        { ok: false, error: "Sender number and transaction ID are required." },
        { status: 400 }
      );
    }

    const amount = Number(body.paidAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      return Response.json({ ok: false, error: "Paid amount must be valid." }, { status: 400 });
    }

    const admission = await createAdmission({
      studentName: body.studentName.trim(),
      email: body.email.trim(),
      phone: body.phone.trim(),
      courseName,
      paymentMethod: body.paymentMethod,
      senderNumber: body.senderNumber.trim(),
      transactionId: body.transactionId.trim(),
      paidAmount: amount,
      note: body.note?.trim() ?? "",
      liveCourseId: liveCourseId ?? null,
    });

    revalidateTag(ADMIN_OVERVIEW_CACHE_TAG, "max");
    return Response.json({ ok: true, admission }, { status: 201 });
  } catch (error) {
    return Response.json(
      { ok: false, error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const cookieStore = await cookies();
    const session = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
    if (!verifyAdminSessionToken(session)) {
      return Response.json({ ok: false, error: "Unauthorized." }, { status: 401 });
    }

    const body = (await request.json()) as {
      id?: number;
      status?: string;
      verifiedBy?: string;
      verificationNote?: string;
    };

    const id = Number(body.id);
    if (!Number.isInteger(id) || id <= 0) {
      return Response.json({ ok: false, error: "Valid admission id required." }, { status: 400 });
    }

    if (!body.status || !isAdmissionStatus(body.status)) {
      return Response.json({ ok: false, error: "Valid status required." }, { status: 400 });
    }

    const currentAdmission = await getAdmissionById(id);
    if (
      body.status === "admission_confirmed" &&
      currentAdmission.status !== "payment_verified"
    ) {
      return Response.json(
        { ok: false, error: "Verify payment first, then confirm admission." },
        { status: 400 }
      );
    }

    const admission = await updateAdmissionStatus({
      id,
      status: body.status,
      verifiedBy: body.verifiedBy?.trim(),
      verificationNote: body.verificationNote?.trim(),
    });

    revalidateTag(ADMIN_OVERVIEW_CACHE_TAG, "max");
    return Response.json({ ok: true, admission });
  } catch (error) {
    return Response.json(
      { ok: false, error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}
