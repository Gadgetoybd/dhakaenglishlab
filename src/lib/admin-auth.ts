import { createHmac, pbkdf2Sync, timingSafeEqual } from "crypto";

export const ADMIN_SESSION_COOKIE = "del_admin_session";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 8; // 8 hours

type AdminAuthConfig = {
  username: string;
  password?: string;
  passwordHash?: string;
  sessionSecret: string;
};

function toBase64Url(value: string) {
  return Buffer.from(value, "utf8").toString("base64url");
}

function fromBase64Url(value: string) {
  return Buffer.from(value, "base64url").toString("utf8");
}

function getRequiredEnv(name: "ADMIN_USERNAME" | "ADMIN_PASSWORD" | "ADMIN_SESSION_SECRET") {
  const value = process.env[name];
  if (!value || value.trim().length < 1) {
    throw new Error(`Missing required admin auth env: ${name}`);
  }
  return value.trim();
}

function getConfig(): AdminAuthConfig {
  const password = process.env.ADMIN_PASSWORD?.trim();
  const passwordHash = process.env.ADMIN_PASSWORD_HASH?.trim();
  if (!password && !passwordHash) {
    throw new Error("Missing required admin auth env: ADMIN_PASSWORD or ADMIN_PASSWORD_HASH");
  }

  return {
    username: getRequiredEnv("ADMIN_USERNAME"),
    password,
    passwordHash,
    sessionSecret: getRequiredEnv("ADMIN_SESSION_SECRET"),
  };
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

export function isAdminAuthConfigured() {
  try {
    getConfig();
    return true;
  } catch {
    return false;
  }
}

export function createAdminSessionToken() {
  const { sessionSecret, username } = getConfig();
  const payloadData = JSON.stringify({
    usr: username,
    exp: Date.now() + SESSION_MAX_AGE_SECONDS * 1000,
  });
  const payload = toBase64Url(payloadData);
  const signature = sign(payload, sessionSecret);
  return `${payload}.${signature}`;
}

export function verifyAdminSessionToken(token?: string | null) {
  try {
    if (!token) return false;
    const [payload, signature] = token.split(".");
    if (!payload || !signature) return false;

    const { sessionSecret, username } = getConfig();
    const expectedSignature = sign(payload, sessionSecret);
    if (!safeEqual(signature, expectedSignature)) return false;

    const payloadRaw = fromBase64Url(payload);
    const parsed = JSON.parse(payloadRaw) as { usr?: string; exp?: number };
    if (parsed.usr !== username) return false;
    if (!parsed.exp || !Number.isFinite(parsed.exp)) return false;
    return Date.now() < parsed.exp;
  } catch {
    return false;
  }
}

export function isValidAdminLogin(username: string, password: string) {
  const config = getConfig();
  if (!safeEqual(username, config.username)) return false;

  if (config.passwordHash) {
    const segments = config.passwordHash.includes("$")
      ? config.passwordHash.split("$")
      : config.passwordHash.split(":");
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

  if (!config.password) return false;
  return safeEqual(password, config.password);
}

export function getAdminSessionMaxAge() {
  return SESSION_MAX_AGE_SECONDS;
}
