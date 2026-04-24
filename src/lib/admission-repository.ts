import { getSupabaseServerClient } from "@/lib/supabase-server";
import type { AdmissionApplication, AdmissionStatus, PaymentMethod } from "@/lib/types";

type AdmissionCreateInput = {
  studentName: string;
  email: string;
  phone: string;
  courseName: string;
  paymentMethod: PaymentMethod;
  senderNumber: string;
  transactionId: string;
  paidAmount: number;
  note: string;
  liveCourseId?: number | null;
};

type AdmissionUpdateInput = {
  id: number;
  status: AdmissionStatus;
  verifiedBy?: string;
  verificationNote?: string;
};

const SELECT_COLUMNS = `
  id,
  created_at,
  updated_at,
  student_name,
  email,
  phone,
  course_name,
  payment_method,
  sender_number,
  transaction_id,
  paid_amount,
  note,
  status,
  verified_by,
  verification_note,
  live_course_id
`;

export async function createAdmission(input: AdmissionCreateInput): Promise<AdmissionApplication> {
  const supabase = getSupabaseServerClient();
  const payload = {
    student_name: input.studentName,
    email: input.email.trim().toLowerCase(),
    phone: input.phone,
    course_name: input.courseName,
    payment_method: input.paymentMethod,
    sender_number: input.senderNumber,
    transaction_id: input.transactionId,
    paid_amount: input.paidAmount,
    note: input.note,
    status: "payment_submitted" as const,
    live_course_id: input.liveCourseId ?? null,
  };

  const { data, error } = await supabase
    .from("admissions")
    .insert(payload)
    .select(SELECT_COLUMNS)
    .single<AdmissionApplication>();

  if (error || !data) {
    throw new Error(error?.message || "Failed to create admission.");
  }

  return data;
}

export async function listAdmissions(): Promise<AdmissionApplication[]> {
  const supabase = getSupabaseServerClient();
  const { data, error } = await supabase
    .from("admissions")
    .select(SELECT_COLUMNS)
    .order("created_at", { ascending: false })
    .returns<AdmissionApplication[]>();

  if (error) {
    throw new Error(error.message || "Failed to list admissions.");
  }

  return data ?? [];
}

export async function listAdmissionsByStudentEmail(studentEmail: string): Promise<AdmissionApplication[]> {
  const needle = studentEmail.trim();
  if (!needle) return [];

  const supabase = getSupabaseServerClient();
  const { data, error } = await supabase
    .from("admissions")
    .select(SELECT_COLUMNS)
    .ilike("email", needle)
    .order("created_at", { ascending: false })
    .returns<AdmissionApplication[]>();

  if (error) {
    throw new Error(error.message || "Failed to load your admissions.");
  }

  return data ?? [];
}

export async function getAdmissionById(id: number): Promise<AdmissionApplication> {
  const supabase = getSupabaseServerClient();
  const { data, error } = await supabase
    .from("admissions")
    .select(SELECT_COLUMNS)
    .eq("id", id)
    .single<AdmissionApplication>();

  if (error || !data) {
    throw new Error(error?.message || "Admission not found.");
  }

  return data;
}

export async function updateAdmissionStatus(input: AdmissionUpdateInput): Promise<AdmissionApplication> {
  const supabase = getSupabaseServerClient();
  const updatePayload = {
    status: input.status,
    verified_by: input.verifiedBy ?? null,
    verification_note: input.verificationNote ?? null,
  };

  const { data, error } = await supabase
    .from("admissions")
    .update(updatePayload)
    .eq("id", input.id)
    .select(SELECT_COLUMNS)
    .single<AdmissionApplication>();

  if (error || !data) {
    throw new Error(error?.message || "Failed to update admission status.");
  }

  return data;
}
