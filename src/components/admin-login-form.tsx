"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

function EyeIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden className="h-5 w-5">
      <path d="M2 12s3.8-6 10-6 10 6 10 6-3.8 6-10 6-10-6-10-6Z" />
      <circle cx="12" cy="12" r="2.8" />
    </svg>
  );
}

function EyeOffIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden className="h-5 w-5">
      <path d="M3 3l18 18" />
      <path d="M10.6 6.2A11.2 11.2 0 0 1 12 6c6.2 0 10 6 10 6a19.3 19.3 0 0 1-3.5 4.2" />
      <path d="M6 7.3A19.3 19.3 0 0 0 2 12s3.8 6 10 6c1.9 0 3.6-.5 5-1.3" />
      <path d="M9.9 9.9A3 3 0 1 0 14.1 14.1" />
    </svg>
  );
}

export default function AdminLoginForm() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [status, setStatus] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsLoading(true);
    setStatus("");
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Login failed.");
      }
      setStatus("Login successful. Redirecting...");
      router.push("/admin");
      router.refresh();
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Login failed.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <label className="grid gap-1 text-sm">
        <span>Username</span>
        <input
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          className="w-full rounded-xl border border-[#d8e2f5] px-3 py-2"
          placeholder="Enter admin username"
          required
        />
      </label>
      <label className="grid gap-1 text-sm">
        <span>Password</span>
        <div className="relative">
          <input
            type={showPassword ? "text" : "password"}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="w-full rounded-xl border border-[#d8e2f5] px-3 py-2 pr-12"
            placeholder="Enter admin password"
            required
          />
          <button
            type="button"
            onClick={() => setShowPassword((value) => !value)}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-[#3453a8] transition hover:bg-[#edf3ff]"
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? <EyeOffIcon /> : <EyeIcon />}
          </button>
        </div>
      </label>
      <button
        type="submit"
        disabled={isLoading}
        className="cursor-pointer rounded-full bg-[#1f2d57] px-5 py-2.5 font-semibold text-white disabled:opacity-70"
      >
        {isLoading ? "Signing in..." : "Login to Admin"}
      </button>
      <p className="text-sm text-[#6e7b9a]">{status}</p>
    </form>
  );
}
