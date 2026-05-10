"use client";

import { useEffect, useState } from "react";
import SiteFooter from "@/components/site-footer";
import SiteHeader from "@/components/site-header";
import { getHeaderLinks } from "@/lib/site-navigation";
import type { LiveCourse, PaymentMethod, SiteContent } from "@/lib/types";

type Props = {
  content: SiteContent;
  studentLoggedIn?: boolean;
  liveCourses: LiveCourse[];
  initialLiveCourseId?: number;
};

const PAYMENT_ACCOUNT_GUIDE: Record<PaymentMethod, { title: string; account: string }> = {
  bkash: { title: "bKash Personal", account: "01711-111111" },
  nagad: { title: "Nagad Personal", account: "01822-222222" },
  upay: { title: "Upay Personal", account: "01933-333333" },
  rocket: { title: "Rocket Personal", account: "01644-444444" },
};

function applyLiveCourseSelection(
  courseId: string,
  liveCourses: LiveCourse[],
  prev: {
    name: string;
    email: string;
    phone: string;
    courseName: string;
    liveCourseId: string;
    paymentMethod: PaymentMethod;
    senderNumber: string;
    transactionId: string;
    paidAmount: string;
    note: string;
  }
) {
  if (!courseId) {
    return { ...prev, liveCourseId: "", courseName: "", paidAmount: prev.paidAmount };
  }
  const id = Number(courseId);
  const course = liveCourses.find((c) => c.id === id);
  if (!course) {
    return { ...prev, liveCourseId: courseId };
  }
  return {
    ...prev,
    liveCourseId: courseId,
    courseName: `[Live] ${course.title}`,
    paidAmount:
      course.price_bdt > 0 ? String(Math.round(Number(course.price_bdt))) : prev.paidAmount,
  };
}

export default function AdmissionPageClient({
  content,
  studentLoggedIn = false,
  liveCourses,
  initialLiveCourseId,
}: Props) {
  const [isDark, setIsDark] = useState(() => {
    if (typeof window === "undefined") return false;
    return localStorage.getItem("del-theme") === "dark";
  });
  const [status, setStatus] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    courseName: "",
    liveCourseId: "",
    paymentMethod: "bkash" as PaymentMethod,
    senderNumber: "",
    transactionId: "",
    paidAmount: "",
    note: "",
  });

  useEffect(() => {
    document.body.classList.toggle("dark", isDark);
  }, [isDark]);

  useEffect(() => {
    if (!initialLiveCourseId || !liveCourses.some((c) => c.id === initialLiveCourseId)) return;
    const timer = window.setTimeout(() => {
      setForm((prev) => applyLiveCourseSelection(String(initialLiveCourseId), liveCourses, prev));
    }, 0);
    return () => window.clearTimeout(timer);
  }, [initialLiveCourseId, liveCourses]);

  const toggleTheme = () => {
    const nextDark = !isDark;
    setIsDark(nextDark);
    document.body.classList.toggle("dark", nextDark);
    localStorage.setItem("del-theme", nextDark ? "dark" : "light");
  };

  const onChange =
    (key: keyof typeof form) =>
    (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
      setForm((prev) => ({ ...prev, [key]: event.target.value }));
    };

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);
    setStatus("");

    try {
      const response = await fetch("/api/admissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentName: form.name,
          email: form.email,
          phone: form.phone,
          courseName: form.courseName,
          liveCourseId: form.liveCourseId ? Number(form.liveCourseId) : undefined,
          paymentMethod: form.paymentMethod,
          senderNumber: form.senderNumber,
          transactionId: form.transactionId,
          paidAmount: Number(form.paidAmount),
          note: form.note,
        }),
      });

      const result = (await response.json()) as { ok: boolean; error?: string };
      if (!response.ok || !result.ok) {
        throw new Error(result.error || "Failed to submit admission request.");
      }

      setStatus(
        "Admission request submitted successfully. Admin will verify payment and confirm soon."
      );
      setForm({
        name: "",
        email: "",
        phone: "",
        courseName: "",
        liveCourseId: "",
        paymentMethod: "bkash",
        senderNumber: "",
        transactionId: "",
        paidAmount: "",
        note: "",
      });
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Submission failed.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSearch = (query: string) => {
    const cleanQuery = query.trim().toLowerCase();
    if (!cleanQuery) return;
    const cards = Array.from(
      document.querySelectorAll<HTMLElement>(".card, .lesson-card, .testimonial-card")
    );
    const found = cards.find((card) => card.textContent?.toLowerCase().includes(cleanQuery));
    if (!found) return alert("No matching lessons found yet. Try another keyword.");
    found.scrollIntoView({ behavior: "smooth", block: "center" });
    found.style.outline = "2px solid var(--primary)";
    window.setTimeout(() => {
      found.style.outline = "";
    }, 1200);
  };

  const mapQuickLinkHref = (href: string) => {
    if (!href.startsWith("#")) return href;
    return `/${href}`;
  };

  const onStudentLogout = async () => {
    await fetch("/api/student/logout", { method: "POST" });
    window.location.href = "/";
  };

  return (
    <>
      <SiteHeader
        logoHref="/"
        links={getHeaderLinks({ studentLoggedIn })}
        isDark={isDark}
        onToggleTheme={toggleTheme}
        onSearch={handleSearch}
        onStudentLogout={studentLoggedIn ? onStudentLogout : undefined}
      />

      <main>
        <section className="section" id="admission-page">
          <div className="container">
            <div className="section-head">
              <p className="eyebrow">Admission</p>
              <h2>Submit Admission Request</h2>
              <p className="subtitle">
                Manual payment করে নিচের form submit করুন। Admin dashboard থেকে verify হলে admission
                confirm হবে।
              </p>
            </div>

            <form className="contact-form" onSubmit={onSubmit}>
              <div className="contact-form-row">
                <div className="contact-form-field">
                  <label htmlFor="admission-name">Student name</label>
                  <input
                    id="admission-name"
                    value={form.name}
                    onChange={onChange("name")}
                    placeholder="Your full name"
                    required
                  />
                </div>
                <div className="contact-form-field">
                  <label htmlFor="admission-phone">Phone</label>
                  <input
                    id="admission-phone"
                    value={form.phone}
                    onChange={onChange("phone")}
                    placeholder="01XXXXXXXXX"
                    required
                  />
                </div>
              </div>

              <div className="contact-form-row">
                <div className="contact-form-field">
                  <label htmlFor="admission-email">Email</label>
                  <input
                    id="admission-email"
                    type="email"
                    value={form.email}
                    onChange={onChange("email")}
                    placeholder="you@example.com"
                    required
                  />
                </div>
                <div className="contact-form-field">
                  <label htmlFor="admission-live-course">Live course (optional)</label>
                  <select
                    id="admission-live-course"
                    value={form.liveCourseId}
                    onChange={(e) =>
                      setForm((prev) => applyLiveCourseSelection(e.target.value, liveCourses, prev))
                    }
                  >
                    <option value="">— General / type course name below —</option>
                    {liveCourses
                      .filter((c) => c.accepting_admissions)
                      .map((c) => (
                        <option key={c.id} value={String(c.id)}>
                          {c.title} ({c.price_bdt > 0 ? `৳${Math.round(c.price_bdt)}` : "Fee TBA"})
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              <div className="contact-form-row">
                <div className="contact-form-field">
                  <label htmlFor="admission-course">Course name</label>
                  <input
                    id="admission-course"
                    value={form.courseName}
                    onChange={onChange("courseName")}
                    placeholder="IELTS / Spoken English (or choose a live course above)"
                    required
                    disabled={Boolean(form.liveCourseId)}
                  />
                </div>
              </div>

              <div className="contact-form-row">
                <div className="contact-form-field">
                  <label htmlFor="admission-method">Payment method</label>
                  <select
                    id="admission-method"
                    value={form.paymentMethod}
                    onChange={onChange("paymentMethod")}
                  >
                    <option value="bkash">bKash</option>
                    <option value="nagad">Nagad</option>
                    <option value="upay">Upay</option>
                    <option value="rocket">Rocket</option>
                  </select>
                </div>
                <div className="contact-form-field">
                  <label htmlFor="admission-amount">Paid amount (BDT)</label>
                  <input
                    id="admission-amount"
                    type="number"
                    min="1"
                    step="1"
                    value={form.paidAmount}
                    onChange={onChange("paidAmount")}
                    placeholder="e.g. 1500"
                    required
                  />
                </div>
              </div>

              <div className="payment-guide">
                <p className="payment-guide-title">Manual payment number</p>
                <p>
                  {PAYMENT_ACCOUNT_GUIDE[form.paymentMethod].title}:{" "}
                  {PAYMENT_ACCOUNT_GUIDE[form.paymentMethod].account}
                </p>
              </div>

              <div className="contact-form-row">
                <div className="contact-form-field">
                  <label htmlFor="admission-sender">Sender number</label>
                  <input
                    id="admission-sender"
                    value={form.senderNumber}
                    onChange={onChange("senderNumber")}
                    placeholder="যে নম্বর থেকে payment করেছেন"
                    required
                  />
                </div>
                <div className="contact-form-field">
                  <label htmlFor="admission-trx">Transaction ID</label>
                  <input
                    id="admission-trx"
                    value={form.transactionId}
                    onChange={onChange("transactionId")}
                    placeholder="Example: 9A2B3C4D"
                    required
                  />
                </div>
              </div>

              <div className="contact-form-field contact-form-field--grow">
                <label htmlFor="admission-note">Additional note (optional)</label>
                <textarea
                  id="admission-note"
                  rows={4}
                  value={form.note}
                  onChange={onChange("note")}
                  placeholder="Batch preference / any request"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="btn btn-primary contact-form-submit"
              >
                {isSubmitting ? "Submitting..." : "Submit Admission"}
              </button>
              <div className="contact-form-status" aria-live="polite">
                {status}
              </div>
            </form>
          </div>
        </section>
      </main>

      <SiteFooter
        footer={content.footer}
        whatsappNumber={content.branding.whatsappNumber}
        mapQuickLinkHref={mapQuickLinkHref}
      />
    </>
  );
}
