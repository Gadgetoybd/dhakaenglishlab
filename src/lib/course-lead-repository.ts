import { mkdir, readFile, writeFile } from "fs/promises";
import path from "path";
import { getSupabaseServerClient } from "@/lib/supabase-server";
import { getWritableFilePath } from "@/lib/writable-data-dir";
import type { CourseLead, CourseLeadStatus, PaymentMethod } from "@/lib/types";

/**
 * Course Leads repository — captures top-of-funnel inquiries from marketing
 * landing pages (e.g. /ielts-reading-admission) AND optional payment info
 * (bKash/Nagad/Upay/Rocket) that admins can verify.
 *
 * Persistence strategy mirrors other repos in this project:
 * 1. Try Supabase first (`course_leads` table — see SQL note below).
 * 2. Fall back to a local JSON file at `data/course-leads.local.json` so the
 *    feature still works during local dev without Supabase.
 *
 * Suggested Supabase table:
 *   create table public.course_leads (
 *     id bigserial primary key,
 *     created_at timestamptz default now(),
 *     updated_at timestamptz default now(),
 *     source text not null default 'ielts_reading',
 *     full_name text not null,
 *     phone text not null,
 *     email text,
 *     current_level text,
 *     target_band text,
 *     reason text,
 *     message text,
 *     status text not null default 'new',
 *     admin_note text,
 *     payment_method text,         -- bkash | nagad | upay | rocket
 *     sender_number text,
 *     transaction_id text,
 *     paid_amount numeric,
 *     verified_by text,
 *     verification_note text
 *   );
 *
 * Migration for existing course_leads tables (run once):
 *   alter table public.course_leads
 *     add column if not exists payment_method text,
 *     add column if not exists sender_number text,
 *     add column if not exists transaction_id text,
 *     add column if not exists paid_amount numeric,
 *     add column if not exists verified_by text,
 *     add column if not exists verification_note text;
 */

const LOCAL_FILE_PATH = getWritableFilePath("course-leads.local.json");

const VALID_STATUSES: CourseLeadStatus[] = [
  "new",
  "contacted",
  "payment_submitted",
  "payment_verified",
  "converted",
  "closed",
];

const VALID_PAYMENT_METHODS: PaymentMethod[] = ["bkash", "nagad", "upay", "rocket"];

const SELECT_COLUMNS =
  "id,created_at,updated_at,source,full_name,phone,email,current_level,target_band,reason,message,status,admin_note,payment_method,sender_number,transaction_id,paid_amount,verified_by,verification_note";

type LocalStore = {
  leads: CourseLead[];
  nextId: number;
};

async function readLocalStore(): Promise<LocalStore> {
  try {
    const raw = await readFile(LOCAL_FILE_PATH, "utf8");
    const parsed = JSON.parse(raw) as LocalStore;
    const leads = (parsed.leads || []).map(normalizeLeadShape);
    return { leads, nextId: parsed.nextId || 1 };
  } catch {
    return { leads: [], nextId: 1 };
  }
}

async function writeLocalStore(store: LocalStore) {
  try {
    await mkdir(path.dirname(LOCAL_FILE_PATH), { recursive: true });
    await writeFile(LOCAL_FILE_PATH, JSON.stringify(store, null, 2), "utf8");
  } catch (err) {
    console.warn("[course-lead-repository] local persistence skipped:", err);
  }
}

/**
 * Backfill payment-related fields on legacy records so the admin UI can rely
 * on the full shape regardless of whether the row was created before payment
 * was introduced.
 */
function normalizeLeadShape(lead: Partial<CourseLead> & { id: number }): CourseLead {
  return {
    id: lead.id,
    created_at: lead.created_at ?? new Date().toISOString(),
    updated_at: lead.updated_at ?? lead.created_at ?? new Date().toISOString(),
    source: lead.source ?? "ielts_reading",
    full_name: lead.full_name ?? "",
    phone: lead.phone ?? "",
    email: lead.email ?? null,
    current_level: lead.current_level ?? null,
    target_band: lead.target_band ?? null,
    reason: lead.reason ?? null,
    message: lead.message ?? null,
    status: (lead.status as CourseLeadStatus) ?? "new",
    admin_note: lead.admin_note ?? null,
    payment_method: (lead.payment_method as PaymentMethod | null) ?? null,
    sender_number: lead.sender_number ?? null,
    transaction_id: lead.transaction_id ?? null,
    paid_amount:
      typeof lead.paid_amount === "number" && Number.isFinite(lead.paid_amount)
        ? lead.paid_amount
        : null,
    verified_by: lead.verified_by ?? null,
    verification_note: lead.verification_note ?? null,
  };
}

function nowIso() {
  return new Date().toISOString();
}

function sanitizeText(value: string | undefined | null, maxLength = 1000) {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return trimmed.slice(0, maxLength);
}

function sanitizePhone(value: string) {
  return value.replace(/[\s\-()]/g, "").slice(0, 32);
}

function sanitizePaymentMethod(value: unknown): PaymentMethod | null {
  if (typeof value !== "string") return null;
  const normalized = value.trim().toLowerCase();
  return (VALID_PAYMENT_METHODS as string[]).includes(normalized)
    ? (normalized as PaymentMethod)
    : null;
}

function sanitizePaidAmount(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const num = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(num) || num < 0) return null;
  return Math.round(num * 100) / 100;
}

export type CreateCourseLeadInput = {
  source: string;
  fullName: string;
  phone: string;
  email?: string | null;
  currentLevel?: string | null;
  targetBand?: string | null;
  reason?: string | null;
  message?: string | null;
  paymentMethod?: string | null;
  senderNumber?: string | null;
  transactionId?: string | null;
  paidAmount?: number | string | null;
};

export async function createCourseLead(input: CreateCourseLeadInput): Promise<CourseLead> {
  const fullName = (input.fullName || "").trim();
  const phone = sanitizePhone((input.phone || "").trim());
  if (!fullName) throw new Error("Full name is required.");
  if (!phone || phone.length < 6) throw new Error("Valid phone number is required.");

  const source = (input.source || "ielts_reading").trim().slice(0, 64) || "ielts_reading";
  const email = sanitizeText(input.email, 200);
  const currentLevel = sanitizeText(input.currentLevel, 80);
  const targetBand = sanitizeText(input.targetBand, 16);
  const reason = sanitizeText(input.reason, 120);
  const message = sanitizeText(input.message, 2000);

  const paymentMethod = sanitizePaymentMethod(input.paymentMethod);
  const senderNumber = input.senderNumber ? sanitizePhone(String(input.senderNumber)) : null;
  const transactionId = sanitizeText(input.transactionId, 64);
  const paidAmount = sanitizePaidAmount(input.paidAmount);

  // If payment fields are filled, make sure the bare minimum (method + sender + txid) are present.
  const hasAnyPayment = Boolean(paymentMethod || senderNumber || transactionId || paidAmount);
  if (hasAnyPayment) {
    if (!paymentMethod) throw new Error("Payment method is required.");
    if (!senderNumber || senderNumber.length < 6) {
      throw new Error("Valid sender number is required.");
    }
    if (!transactionId) throw new Error("Transaction ID is required.");
    if (!paidAmount || paidAmount <= 0) throw new Error("Paid amount must be greater than 0.");
  }

  const initialStatus: CourseLeadStatus = hasAnyPayment ? "payment_submitted" : "new";

  const insertPayload = {
    source,
    full_name: fullName,
    phone,
    email,
    current_level: currentLevel,
    target_band: targetBand,
    reason,
    message,
    status: initialStatus,
    payment_method: paymentMethod,
    sender_number: senderNumber,
    transaction_id: transactionId,
    paid_amount: paidAmount,
  } as const;

  // Try Supabase first.
  try {
    const supabase = getSupabaseServerClient();
    const { data, error } = await supabase
      .from("course_leads")
      .insert(insertPayload)
      .select(SELECT_COLUMNS)
      .single<CourseLead>();
    if (!error && data) return normalizeLeadShape(data);
  } catch {
    // ignore — fall through to local fallback
  }

  const store = await readLocalStore();
  const lead: CourseLead = {
    id: store.nextId,
    created_at: nowIso(),
    updated_at: nowIso(),
    source,
    full_name: fullName,
    phone,
    email,
    current_level: currentLevel,
    target_band: targetBand,
    reason,
    message,
    status: initialStatus,
    admin_note: null,
    payment_method: paymentMethod,
    sender_number: senderNumber,
    transaction_id: transactionId,
    paid_amount: paidAmount,
    verified_by: null,
    verification_note: null,
  };
  store.leads.push(lead);
  store.nextId = store.nextId + 1;
  await writeLocalStore(store);
  return lead;
}

export async function listCourseLeads(): Promise<CourseLead[]> {
  try {
    const supabase = getSupabaseServerClient();
    const { data, error } = await supabase
      .from("course_leads")
      .select(SELECT_COLUMNS)
      .order("created_at", { ascending: false })
      .returns<CourseLead[]>();
    if (!error && data) return data.map(normalizeLeadShape);
  } catch {
    // fall through
  }
  const store = await readLocalStore();
  return [...store.leads].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
}

export type UpdateCourseLeadInput = {
  status?: CourseLeadStatus;
  adminNote?: string | null;
  verifiedBy?: string | null;
  verificationNote?: string | null;
};

export async function updateCourseLead(
  id: number,
  input: UpdateCourseLeadInput
): Promise<CourseLead> {
  if (!Number.isInteger(id) || id <= 0) throw new Error("Invalid lead id.");
  if (input.status && !VALID_STATUSES.includes(input.status)) {
    throw new Error("Invalid status value.");
  }

  const patch: Partial<CourseLead> & { updated_at: string } = {
    updated_at: nowIso(),
  };
  if (input.status) patch.status = input.status;
  if (input.adminNote !== undefined) {
    patch.admin_note = sanitizeText(input.adminNote ?? "", 2000);
  }
  if (input.verifiedBy !== undefined) {
    patch.verified_by = sanitizeText(input.verifiedBy ?? "", 200);
  }
  if (input.verificationNote !== undefined) {
    patch.verification_note = sanitizeText(input.verificationNote ?? "", 2000);
  }

  // Auto-stamp verification when status flips to payment_verified.
  if (
    input.status === "payment_verified" &&
    input.verifiedBy === undefined &&
    !patch.verified_by
  ) {
    patch.verified_by = "admin";
  }

  try {
    const supabase = getSupabaseServerClient();
    const { data, error } = await supabase
      .from("course_leads")
      .update(patch)
      .eq("id", id)
      .select(SELECT_COLUMNS)
      .single<CourseLead>();
    if (!error && data) return normalizeLeadShape(data);
  } catch {
    // fall through
  }

  const store = await readLocalStore();
  const idx = store.leads.findIndex((lead) => lead.id === id);
  if (idx < 0) throw new Error("Lead not found.");
  const updated: CourseLead = normalizeLeadShape({ ...store.leads[idx], ...patch });
  store.leads[idx] = updated;
  await writeLocalStore(store);
  return updated;
}

export async function deleteCourseLead(id: number): Promise<void> {
  if (!Number.isInteger(id) || id <= 0) throw new Error("Invalid lead id.");

  let supabaseDeleted = false;
  try {
    const supabase = getSupabaseServerClient();
    const { error } = await supabase.from("course_leads").delete().eq("id", id);
    if (!error) supabaseDeleted = true;
  } catch {
    // fall through
  }

  if (!supabaseDeleted) {
    const store = await readLocalStore();
    const next = store.leads.filter((lead) => lead.id !== id);
    if (next.length === store.leads.length) {
      throw new Error("Lead not found.");
    }
    await writeLocalStore({ ...store, leads: next });
  }
}
