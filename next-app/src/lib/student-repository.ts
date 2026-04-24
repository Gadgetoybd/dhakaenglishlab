import { pbkdf2Sync, randomBytes, timingSafeEqual } from "crypto";
import { getSupabaseServerClient } from "@/lib/supabase-server";
import type { StudentPublicProfile, StudentRegistrationRecord, StudentUser } from "@/lib/types";

const PASSWORD_ITERATIONS = 120000;
const PASSWORD_DIGEST = "sha256";
const MIN_PASSWORD_LENGTH = 6;

type StudentRow = Pick<
  StudentUser,
  "id" | "created_at" | "updated_at" | "full_name" | "email" | "password_hash" | "last_login_at"
>;

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

function toPublicProfile(
  student: Pick<StudentRow, "id" | "full_name" | "email" | "last_login_at" | "created_at">
) {
  return {
    id: student.id,
    full_name: student.full_name,
    email: student.email,
    last_login_at: student.last_login_at,
    created_at: student.created_at,
  } satisfies StudentPublicProfile;
}

function hashPassword(password: string) {
  const salt = randomBytes(16);
  const derived = pbkdf2Sync(password, salt, PASSWORD_ITERATIONS, 32, PASSWORD_DIGEST);
  return `pbkdf2:${PASSWORD_ITERATIONS}:${PASSWORD_DIGEST}:${salt.toString("hex")}:${derived.toString("hex")}`;
}

function verifyPassword(password: string, hash: string) {
  const segments = hash.split(":");
  const [scheme, iterationsRaw, digest, saltHex, hashHex] = segments;
  if (scheme !== "pbkdf2" || !iterationsRaw || !digest || !saltHex || !hashHex) return false;
  const iterations = Number(iterationsRaw);
  if (!Number.isInteger(iterations) || iterations < 50000) return false;

  const salt = Buffer.from(saltHex, "hex");
  const expectedHash = Buffer.from(hashHex, "hex");
  if (!salt.length || !expectedHash.length) return false;

  const derived = pbkdf2Sync(password, salt, iterations, expectedHash.length, digest);
  if (derived.length !== expectedHash.length) return false;
  return timingSafeEqual(derived, expectedHash);
}

export async function registerStudent(input: {
  fullName: string;
  email: string;
  password: string;
}): Promise<StudentPublicProfile> {
  const fullName = input.fullName.trim();
  const email = normalizeEmail(input.email);
  const password = input.password;

  if (!fullName) throw new Error("Full name is required.");
  if (!email || !email.includes("@")) throw new Error("Valid email is required.");
  if (password.length < MIN_PASSWORD_LENGTH) {
    throw new Error(`Password must be at least ${MIN_PASSWORD_LENGTH} characters.`);
  }

  const supabase = getSupabaseServerClient();
  const passwordHash = hashPassword(password);
  const { data, error } = await supabase
    .from("student_users")
    .insert({
      full_name: fullName,
      email,
      password_hash: passwordHash,
    })
    .select("id,full_name,email,last_login_at,created_at")
    .single<Pick<StudentRow, "id" | "full_name" | "email" | "last_login_at" | "created_at">>();

  if (error) {
    if (error.code === "23505") throw new Error("An account already exists with this email.");
    throw new Error(error.message || "Failed to register student.");
  }
  if (!data) throw new Error("Failed to register student.");
  return toPublicProfile(data);
}

export async function loginStudent(input: {
  email: string;
  password: string;
}): Promise<StudentPublicProfile> {
  const email = normalizeEmail(input.email);
  const password = input.password;
  if (!email || !password) throw new Error("Email and password are required.");

  const supabase = getSupabaseServerClient();
  const { data, error } = await supabase
    .from("student_users")
    .select("id,full_name,email,password_hash,last_login_at,created_at")
    .eq("email", email)
    .single<Pick<StudentRow, "id" | "full_name" | "email" | "password_hash" | "last_login_at" | "created_at">>();

  if (error || !data) throw new Error("Invalid email or password.");
  if (!verifyPassword(password, data.password_hash)) throw new Error("Invalid email or password.");

  await supabase.from("student_users").update({ last_login_at: new Date().toISOString() }).eq("id", data.id);

  return toPublicProfile({
    ...data,
    last_login_at: new Date().toISOString(),
  });
}

export async function getStudentPublicProfileById(studentId: number): Promise<StudentPublicProfile | null> {
  const supabase = getSupabaseServerClient();
  const { data, error } = await supabase
    .from("student_users")
    .select("id,full_name,email,last_login_at,created_at")
    .eq("id", studentId)
    .single<Pick<StudentRow, "id" | "full_name" | "email" | "last_login_at" | "created_at">>();

  if (error || !data) return null;
  return toPublicProfile(data);
}

export async function listStudentRegistrations(): Promise<StudentRegistrationRecord[]> {
  const supabase = getSupabaseServerClient();
  const { data, error } = await supabase
    .from("student_users")
    .select("id,full_name,email,created_at,last_login_at")
    .order("created_at", { ascending: false })
    .returns<StudentRegistrationRecord[]>();

  if (error) {
    throw new Error(error.message || "Failed to load student registrations.");
  }

  return data ?? [];
}

export async function deleteStudentRegistration(studentId: number): Promise<void> {
  if (!Number.isInteger(studentId) || studentId <= 0) {
    throw new Error("Invalid student id.");
  }

  const supabase = getSupabaseServerClient();
  const { error } = await supabase.from("student_users").delete().eq("id", studentId);

  if (error) {
    throw new Error(error.message || "Failed to delete student registration.");
  }
}
