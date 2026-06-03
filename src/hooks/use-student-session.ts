"use client";

import { useEffect, useState } from "react";

let cachedLoggedIn: boolean | null = null;
let inflight: Promise<boolean> | null = null;

async function fetchStudentLoggedIn(): Promise<boolean> {
  if (cachedLoggedIn !== null) return cachedLoggedIn;
  if (inflight) return inflight;

  inflight = fetch("/api/student/session", { credentials: "include", cache: "no-store" })
    .then(async (res) => {
      const data = (await res.json()) as { loggedIn?: boolean };
      const loggedIn = Boolean(data.loggedIn);
      cachedLoggedIn = loggedIn;
      return loggedIn;
    })
    .catch(() => {
      cachedLoggedIn = false;
      return false;
    })
    .finally(() => {
      inflight = null;
    });

  return inflight;
}

/** Client-side student session (avoids `cookies()` on every page — faster navigations). */
export function useStudentLoggedIn(serverHint?: boolean) {
  const [loggedIn, setLoggedIn] = useState(() =>
    serverHint !== undefined ? serverHint : cachedLoggedIn ?? false
  );

  useEffect(() => {
    let cancelled = false;
    void fetchStudentLoggedIn().then((next) => {
      if (!cancelled) setLoggedIn(next);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return loggedIn;
}

export function clearStudentSessionCache() {
  cachedLoggedIn = null;
  inflight = null;
}
