import { NextResponse } from "next/server";
import {
  ADMIN_SESSION_COOKIE,
  createAdminSessionToken,
  getAdminSessionMaxAge,
  isAdminAuthConfigured,
  isValidAdminLogin,
} from "@/lib/admin-auth";

export const runtime = "nodejs";

const MAX_FAILED_ATTEMPTS = 5;
const ATTEMPT_WINDOW_MS = 15 * 60 * 1000;
const LOCKOUT_MS = 15 * 60 * 1000;

const loginAttempts = new Map<string, { failedCount: number; firstAttemptAt: number; lockedUntil: number }>();

function getClientIp(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return request.headers.get("x-real-ip") || "unknown";
}

function setNoStore(response: NextResponse) {
  response.headers.set("Cache-Control", "no-store");
  return response;
}

function getAttemptState(ip: string) {
  const now = Date.now();
  const current = loginAttempts.get(ip);
  if (!current) {
    const initial = { failedCount: 0, firstAttemptAt: now, lockedUntil: 0 };
    loginAttempts.set(ip, initial);
    return initial;
  }

  if (current.lockedUntil && current.lockedUntil > now) {
    return current;
  }

  if (now - current.firstAttemptAt > ATTEMPT_WINDOW_MS) {
    const reset = { failedCount: 0, firstAttemptAt: now, lockedUntil: 0 };
    loginAttempts.set(ip, reset);
    return reset;
  }

  return current;
}

export async function POST(request: Request) {
  try {
    if (!isAdminAuthConfigured()) {
      return setNoStore(
        NextResponse.json({ ok: false, error: "Admin auth is not configured." }, { status: 500 })
      );
    }

    const ip = getClientIp(request);
    const now = Date.now();
    const state = getAttemptState(ip);
    if (state.lockedUntil && state.lockedUntil > now) {
      const retryAfterSeconds = Math.ceil((state.lockedUntil - now) / 1000);
      const response = NextResponse.json(
        {
          ok: false,
          error: `Too many failed attempts. Try again in ${retryAfterSeconds}s.`,
        },
        { status: 429 }
      );
      response.headers.set("Retry-After", String(retryAfterSeconds));
      return setNoStore(response);
    }

    const body = (await request.json()) as { username?: string; password?: string };
    const username = body.username?.trim() || "";
    const password = body.password || "";

    if (!isValidAdminLogin(username, password)) {
      const activeState = getAttemptState(ip);
      activeState.failedCount += 1;
      if (activeState.failedCount >= MAX_FAILED_ATTEMPTS) {
        activeState.lockedUntil = now + LOCKOUT_MS;
      }
      loginAttempts.set(ip, activeState);
      return setNoStore(
        NextResponse.json({ ok: false, error: "Invalid username or password." }, { status: 401 })
      );
    }

    loginAttempts.delete(ip);

    const token = createAdminSessionToken();
    const response = NextResponse.json({ ok: true });
    response.cookies.set(ADMIN_SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: "strict",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: getAdminSessionMaxAge(),
    });

    return setNoStore(response);
  } catch {
    return setNoStore(NextResponse.json({ ok: false, error: "Invalid request." }, { status: 400 }));
  }
}
