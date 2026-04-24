import { createHmac, timingSafeEqual } from "crypto";

export const STUDENT_SESSION_COOKIE = "del_student_session";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

type SessionPayload = {
  sid: number;
  exp: number;
};

function getSessionSecret() {
  const value = process.env.STUDENT_SESSION_SECRET?.trim() || process.env.ADMIN_SESSION_SECRET?.trim();
  if (!value) {
    throw new Error("Missing student session secret. Set STUDENT_SESSION_SECRET in env.");
  }
  return value;
}

function toBase64Url(value: string) {
  return Buffer.from(value, "utf8").toString("base64url");
}

function fromBase64Url(value: string) {
  return Buffer.from(value, "base64url").toString("utf8");
}

function sign(value: string, secret: string) {
  return createHmac("sha256", secret).update(value).digest("hex");
}

function safeEqual(left: string, right: string) {
  const a = Buffer.from(left, "utf8");
  const b = Buffer.from(right, "utf8");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function createStudentSessionToken(studentId: number) {
  const secret = getSessionSecret();
  const payload: SessionPayload = {
    sid: studentId,
    exp: Date.now() + SESSION_MAX_AGE_SECONDS * 1000,
  };
  const encoded = toBase64Url(JSON.stringify(payload));
  const signature = sign(encoded, secret);
  return `${encoded}.${signature}`;
}

export function verifyStudentSessionToken(token?: string | null): SessionPayload | null {
  try {
    if (!token) return null;
    const [encoded, signature] = token.split(".");
    if (!encoded || !signature) return null;

    const secret = getSessionSecret();
    const expectedSignature = sign(encoded, secret);
    if (!safeEqual(signature, expectedSignature)) return null;

    const payload = JSON.parse(fromBase64Url(encoded)) as SessionPayload;
    if (!Number.isInteger(payload.sid) || payload.sid <= 0) return null;
    if (!Number.isFinite(payload.exp) || Date.now() >= payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

export function getStudentSessionMaxAge() {
  return SESSION_MAX_AGE_SECONDS;
}
