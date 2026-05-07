import { pbkdf2Sync, randomBytes, timingSafeEqual } from "crypto";
import { mkdir, readFile, writeFile } from "fs/promises";
import path from "path";
import { getSupabaseServerClient } from "@/lib/supabase-server";
import { getWritableFilePath } from "@/lib/writable-data-dir";
import type { StudentPublicProfile, StudentRegistrationRecord, StudentUser } from "@/lib/types";

const PASSWORD_ITERATIONS = 120000;
const PASSWORD_DIGEST = "sha256";
const MIN_PASSWORD_LENGTH = 6;

type StudentRow = Pick<
  StudentUser,
  "id" | "created_at" | "updated_at" | "full_name" | "email" | "password_hash" | "last_login_at"
>;

const LOCAL_STUDENTS_FILE_PATH = getWritableFilePath("students.local.json");

type LocalStudentsStore = {
  students: StudentRow[];
};

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

async function readLocalStudentsStore(): Promise<LocalStudentsStore> {
  try {
    const raw = await readFile(LOCAL_STUDENTS_FILE_PATH, "utf8");
    const parsed = JSON.parse(raw) as LocalStudentsStore;
    return { students: parsed.students || [] };
  } catch {
    return { students: [] };
  }
}

async function writeLocalStudentsStore(store: LocalStudentsStore) {
  try {
    await mkdir(path.dirname(LOCAL_STUDENTS_FILE_PATH), { recursive: true });
    await writeFile(LOCAL_STUDENTS_FILE_PATH, JSON.stringify(store, null, 2), "utf8");
  } catch (err) {
    console.warn("[student-repository] local persistence skipped:", err);
  }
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

  const passwordHash = hashPassword(password);
  try {
    const supabase = getSupabaseServerClient();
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
  } catch {
    const store = await readLocalStudentsStore();
    if (store.students.some((item) => normalizeEmail(item.email) === email)) {
      throw new Error("An account already exists with this email.");
    }
    const now = new Date().toISOString();
    const nextId = (store.students.at(0)?.id || 0) + 1;
    const localStudent: StudentRow = {
      id: nextId,
      full_name: fullName,
      email,
      password_hash: passwordHash,
      last_login_at: null,
      created_at: now,
      updated_at: now,
    };
    store.students.unshift(localStudent);
    await writeLocalStudentsStore(store);
    return toPublicProfile(localStudent);
  }
}

export async function loginStudent(input: {
  email: string;
  password: string;
}): Promise<StudentPublicProfile> {
  const email = normalizeEmail(input.email);
  const password = input.password;
  if (!email || !password) throw new Error("Email and password are required.");

  try {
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
  } catch {
    const store = await readLocalStudentsStore();
    const found = store.students.find((item) => normalizeEmail(item.email) === email);
    if (!found || !verifyPassword(password, found.password_hash)) {
      throw new Error("Invalid email or password.");
    }
    const now = new Date().toISOString();
    found.last_login_at = now;
    found.updated_at = now;
    await writeLocalStudentsStore(store);
    return toPublicProfile(found);
  }
}

export async function getStudentPublicProfileById(studentId: number): Promise<StudentPublicProfile | null> {
  try {
    const supabase = getSupabaseServerClient();
    const { data, error } = await supabase
      .from("student_users")
      .select("id,full_name,email,last_login_at,created_at")
      .eq("id", studentId)
      .single<Pick<StudentRow, "id" | "full_name" | "email" | "last_login_at" | "created_at">>();

    if (error || !data) return null;
    return toPublicProfile(data);
  } catch {
    const store = await readLocalStudentsStore();
    const found = store.students.find((item) => item.id === studentId);
    return found ? toPublicProfile(found) : null;
  }
}

export async function listStudentRegistrations(): Promise<StudentRegistrationRecord[]> {
  try {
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
  } catch {
    const store = await readLocalStudentsStore();
    return store.students
      .slice()
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .map((item) => ({
        id: item.id,
        full_name: item.full_name,
        email: item.email,
        created_at: item.created_at,
        last_login_at: item.last_login_at,
      }));
  }
}

export async function deleteStudentRegistration(studentId: number): Promise<void> {
  if (!Number.isInteger(studentId) || studentId <= 0) {
    throw new Error("Invalid student id.");
  }

  try {
    const supabase = getSupabaseServerClient();
    const { error } = await supabase.from("student_users").delete().eq("id", studentId);

    if (error) {
      throw new Error(error.message || "Failed to delete student registration.");
    }
  } catch {
    const store = await readLocalStudentsStore();
    const next = store.students.filter((item) => item.id !== studentId);
    if (next.length === store.students.length) {
      throw new Error("Student not found.");
    }
    await writeLocalStudentsStore({ students: next });
  }
}
