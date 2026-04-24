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

export default function StudentRegisterForm() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [status, setStatus] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const isSuccess = status.toLowerCase().includes("successful");

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsLoading(true);
    setStatus("");
    try {
      const response = await fetch("/api/student/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, email, password }),
      });
      const data = (await response.json()) as { ok: boolean; error?: string };
      if (!response.ok || !data.ok) {
        throw new Error(data.error || "Registration failed.");
      }

      setStatus("Registration successful. Redirecting...");
      router.push("/student");
      router.refresh();
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Registration failed.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <label className="grid gap-1.5 text-sm">
        <span className="font-medium text-[#25345f]">Full name</span>
        <input
          value={fullName}
          onChange={(event) => setFullName(event.target.value)}
          className="w-full rounded-xl border border-[#d8e2f5] bg-[#f9fbff] px-3.5 py-2.5 outline-none transition focus:border-[#9bb2e5] focus:bg-white focus:ring-4 focus:ring-[#3453a81a]"
          placeholder="Your full name"
          required
        />
      </label>

      <label className="grid gap-1.5 text-sm">
        <span className="font-medium text-[#25345f]">Email</span>
        <input
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="w-full rounded-xl border border-[#d8e2f5] bg-[#f9fbff] px-3.5 py-2.5 outline-none transition focus:border-[#9bb2e5] focus:bg-white focus:ring-4 focus:ring-[#3453a81a]"
          placeholder="you@example.com"
          required
        />
      </label>

      <label className="grid gap-1.5 text-sm">
        <span className="font-medium text-[#25345f]">Password</span>
        <div className="relative">
          <input
            type={showPassword ? "text" : "password"}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="w-full rounded-xl border border-[#d8e2f5] bg-[#f9fbff] px-3.5 py-2.5 pr-12 outline-none transition focus:border-[#9bb2e5] focus:bg-white focus:ring-4 focus:ring-[#3453a81a]"
            placeholder="At least 6 characters"
            minLength={6}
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
        className="w-full cursor-pointer rounded-xl bg-gradient-to-r from-[#1f2d57] to-[#3453a8] px-5 py-2.5 font-semibold text-white shadow-[0_10px_24px_rgba(31,45,87,0.25)] transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-70"
      >
        {isLoading ? "Creating account..." : "Create Student Account"}
      </button>
      <p className={`min-h-5 text-sm ${isSuccess ? "text-[#137a42]" : "text-[#6e7b9a]"}`}>{status}</p>
    </form>
  );
}
