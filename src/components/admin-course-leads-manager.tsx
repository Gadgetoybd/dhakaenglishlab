"use client";

import { useMemo, useState } from "react";
import type { CourseLead, CourseLeadStatus, PaymentMethod } from "@/lib/types";

type Props = {
  initialLeads: CourseLead[];
};

const STATUS_OPTIONS: { value: CourseLeadStatus; label: string; tone: string }[] = [
  { value: "new", label: "New", tone: "bg-[#fff7e1] text-[#8a6a00] border-[#f0d97c]" },
  { value: "contacted", label: "Contacted", tone: "bg-[#e8f0ff] text-[#1f3eaa] border-[#bcd0ff]" },
  {
    value: "payment_submitted",
    label: "Payment Submitted",
    tone: "bg-[#fff1e7] text-[#a14a00] border-[#f7c79a]",
  },
  {
    value: "payment_verified",
    label: "Payment Verified",
    tone: "bg-[#e6f7ff] text-[#0a5d8a] border-[#9bd6f0]",
  },
  { value: "converted", label: "Converted", tone: "bg-[#e1f7e7] text-[#136a31] border-[#9ed7af]" },
  { value: "closed", label: "Closed", tone: "bg-[#eef0f6] text-[#5b6584] border-[#c8cee0]" },
];

const SOURCE_LABELS: Record<string, string> = {
  ielts_reading: "IELTS Reading Landing",
};

const PAYMENT_LABELS: Record<PaymentMethod, { label: string; color: string; bg: string }> = {
  bkash: { label: "bKash", color: "#a30b53", bg: "#fde2ee" },
  nagad: { label: "Nagad", color: "#a23717", bg: "#fde6dc" },
  upay: { label: "Upay", color: "#a55b00", bg: "#feeacc" },
  rocket: { label: "Rocket", color: "#5b1a99", bg: "#ece1fb" },
};

function statusTone(status: CourseLeadStatus) {
  return STATUS_OPTIONS.find((o) => o.value === status)?.tone || STATUS_OPTIONS[0].tone;
}

function statusLabel(status: CourseLeadStatus) {
  return STATUS_OPTIONS.find((o) => o.value === status)?.label || status;
}

function formatDate(value: string) {
  return new Date(value).toLocaleString("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function formatBdt(amount: number | null) {
  if (amount === null || amount === undefined) return "—";
  return `৳ ${amount.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
}

function buildWhatsAppLink(phone: string) {
  const digits = phone.replace(/[^0-9]/g, "");
  if (!digits) return null;
  // Assume Bangladeshi numbers: prepend 880 if it starts with 0.
  const intl = digits.startsWith("0")
    ? `880${digits.slice(1)}`
    : digits.startsWith("880")
      ? digits
      : `880${digits}`;
  return `https://wa.me/${intl}`;
}

type StatsShape = Record<CourseLeadStatus, number> & { total: number };

export default function AdminCourseLeadsManager({ initialLeads }: Props) {
  const [leads, setLeads] = useState<CourseLead[]>(initialLeads);
  const [filter, setFilter] = useState<"all" | CourseLeadStatus>("all");
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const stats = useMemo<StatsShape>(() => {
    const counts: Record<CourseLeadStatus, number> = {
      new: 0,
      contacted: 0,
      payment_submitted: 0,
      payment_verified: 0,
      converted: 0,
      closed: 0,
    };
    for (const lead of leads) {
      counts[lead.status] = (counts[lead.status] ?? 0) + 1;
    }
    return { total: leads.length, ...counts };
  }, [leads]);

  const totalPaid = useMemo(() => {
    return leads.reduce((sum, lead) => {
      if (
        (lead.status === "payment_verified" || lead.status === "converted") &&
        typeof lead.paid_amount === "number"
      ) {
        return sum + lead.paid_amount;
      }
      return sum;
    }, 0);
  }, [leads]);

  const visibleLeads = useMemo(() => {
    if (filter === "all") return leads;
    return leads.filter((lead) => lead.status === filter);
  }, [leads, filter]);

  const updateStatus = async (lead: CourseLead, nextStatus: CourseLeadStatus) => {
    if (lead.status === nextStatus) return;
    setError(null);
    setBusyId(lead.id);
    try {
      const response = await fetch(`/api/admin/course-leads/${lead.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        lead?: CourseLead;
        error?: string;
      };
      if (!response.ok || !data.ok || !data.lead) {
        throw new Error(data.error || "Failed to update lead.");
      }
      setLeads((prev) => prev.map((item) => (item.id === lead.id ? data.lead! : item)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update lead.");
    } finally {
      setBusyId(null);
    }
  };

  const verifyPayment = async (lead: CourseLead) => {
    setError(null);
    setBusyId(lead.id);
    try {
      const response = await fetch(`/api/admin/course-leads/${lead.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "payment_verified", verifiedBy: "admin" }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        lead?: CourseLead;
        error?: string;
      };
      if (!response.ok || !data.ok || !data.lead) {
        throw new Error(data.error || "Failed to verify payment.");
      }
      setLeads((prev) => prev.map((item) => (item.id === lead.id ? data.lead! : item)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to verify payment.");
    } finally {
      setBusyId(null);
    }
  };

  const removeLead = async (lead: CourseLead) => {
    if (!window.confirm(`Delete lead from ${lead.full_name}? This cannot be undone.`)) return;
    setError(null);
    setBusyId(lead.id);
    try {
      const response = await fetch(`/api/admin/course-leads/${lead.id}`, {
        method: "DELETE",
      });
      const data = (await response.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!response.ok || !data.ok) {
        throw new Error(data.error || "Failed to delete lead.");
      }
      setLeads((prev) => prev.filter((item) => item.id !== lead.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete lead.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-4">
      <section className="rounded-2xl border border-[#dce5f5] bg-white p-5 shadow-sm">
        <p className="text-xs uppercase tracking-[0.12em] text-[#6e7b9a]">Admin</p>
        <h1 className="text-2xl font-bold text-[#1f2d57]">Course Leads</h1>
        <p className="mt-2 text-sm text-[#5f739b]">
          Marketing landing page form submissions (e.g. /ielts-reading-admission). Leads can submit
          payment info (bKash / Nagad / Upay / Rocket) at the same time — verify payments below
          and follow up via WhatsApp.
        </p>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total Leads" value={stats.total} />
        <StatCard label="New" value={stats.new} accent="amber" />
        <StatCard label="Payment Submitted" value={stats.payment_submitted} accent="orange" />
        <StatCard label="Payment Verified" value={stats.payment_verified} accent="sky" />
        <StatCard label="Contacted" value={stats.contacted} accent="blue" />
        <StatCard label="Converted" value={stats.converted} accent="green" />
        <StatCard label="Closed" value={stats.closed} accent="gray" />
        <StatCard label="Total Verified Paid" value={formatBdt(totalPaid)} accent="green" />
      </section>

      <section className="rounded-2xl border border-[#dce5f5] bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-[0.1em] text-[#6e7b9a]">
            Filter:
          </span>
          {(
            [
              "all",
              "new",
              "payment_submitted",
              "payment_verified",
              "contacted",
              "converted",
              "closed",
            ] as const
          ).map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setFilter(value)}
              className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                filter === value
                  ? "border-[#1f2d57] bg-[#1f2d57] text-white"
                  : "border-[#d8e2f5] bg-white text-[#334164] hover:bg-[#f3f6fc]"
              }`}
            >
              {value === "all" ? "All" : statusLabel(value)}
              {value !== "all" ? ` (${stats[value]})` : ` (${stats.total})`}
            </button>
          ))}
        </div>
        {error ? (
          <p className="mt-3 rounded-lg border border-[#f1c3c3] bg-[#fff6f6] p-2 text-sm text-[#9b2f2f]">
            {error}
          </p>
        ) : null}
      </section>

      <section className="space-y-3">
        {visibleLeads.length === 0 ? (
          <div className="rounded-2xl border-2 border-dashed border-[#c9d4ee] bg-white p-10 text-center text-sm text-[#5f739b]">
            কোনো lead নেই {filter !== "all" ? `(${statusLabel(filter)})` : ""}.
          </div>
        ) : null}

        {visibleLeads.map((lead) => {
          const waLink = buildWhatsAppLink(lead.phone);
          const sourceLabel = SOURCE_LABELS[lead.source] || lead.source;
          const hasPayment = Boolean(
            lead.payment_method ||
              lead.sender_number ||
              lead.transaction_id ||
              lead.paid_amount !== null
          );
          const paymentMeta = lead.payment_method ? PAYMENT_LABELS[lead.payment_method] : null;
          return (
            <article
              key={lead.id}
              className="rounded-2xl border border-[#dce5f5] bg-white p-4 shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-bold text-[#1f2d57]">{lead.full_name}</h3>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.1em] ${statusTone(
                        lead.status
                      )}`}
                    >
                      {statusLabel(lead.status)}
                    </span>
                    <span className="rounded-full bg-[#eef2fd] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#3b4a78]">
                      {sourceLabel}
                    </span>
                    {paymentMeta ? (
                      <span
                        className="rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em]"
                        style={{ background: paymentMeta.bg, color: paymentMeta.color }}
                      >
                        {paymentMeta.label}
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-1 text-xs text-[#5f739b]">
                    Submitted {formatDate(lead.created_at)} · ID #{lead.id}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {hasPayment && lead.status === "payment_submitted" ? (
                    <button
                      type="button"
                      onClick={() => verifyPayment(lead)}
                      disabled={busyId === lead.id}
                      className="rounded-full border border-[#9bd6f0] bg-[#e6f7ff] px-3 py-1 text-xs font-semibold text-[#0a5d8a] hover:bg-[#d0eefb] disabled:opacity-40"
                    >
                      ✓ Verify Payment
                    </button>
                  ) : null}
                  <select
                    value={lead.status}
                    onChange={(event) =>
                      updateStatus(lead, event.target.value as CourseLeadStatus)
                    }
                    disabled={busyId === lead.id}
                    className="rounded-lg border border-[#d8e2f5] bg-white px-2 py-1 text-xs text-[#334164]"
                    aria-label="Change lead status"
                  >
                    {STATUS_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        Mark as {option.label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => removeLead(lead)}
                    disabled={busyId === lead.id}
                    className="rounded-full border border-[#f1c3c3] bg-[#fff6f6] px-3 py-1 text-xs font-semibold text-[#9b2f2f] hover:bg-[#fdecec] disabled:opacity-40"
                  >
                    Delete
                  </button>
                </div>
              </div>

              <div className="mt-3 grid gap-2 text-sm md:grid-cols-2">
                <Field label="Phone">
                  <a className="font-semibold text-[#1f2d57] underline" href={`tel:${lead.phone}`}>
                    {lead.phone}
                  </a>
                  {waLink ? (
                    <a
                      href={waLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ml-2 rounded-full bg-[#dcf8e3] px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-[#13864a]"
                    >
                      WhatsApp ↗
                    </a>
                  ) : null}
                </Field>
                {lead.email ? (
                  <Field label="Email">
                    <a className="text-[#1f2d57]" href={`mailto:${lead.email}`}>
                      {lead.email}
                    </a>
                  </Field>
                ) : null}
                {lead.current_level ? (
                  <Field label="Current Level">{lead.current_level}</Field>
                ) : null}
                {lead.target_band ? <Field label="Target Band">{lead.target_band}</Field> : null}
                {lead.reason ? <Field label="Reason">{lead.reason}</Field> : null}
              </div>

              {hasPayment ? (
                <div
                  className="mt-3 grid gap-2 rounded-xl border p-3 md:grid-cols-4"
                  style={{
                    background: paymentMeta ? `${paymentMeta.bg}33` : "#fbfcff",
                    borderColor: paymentMeta ? paymentMeta.color : "#e2e9f5",
                  }}
                >
                  <div className="md:col-span-4">
                    <p
                      className="text-[10px] font-bold uppercase tracking-[0.14em]"
                      style={{ color: paymentMeta ? paymentMeta.color : "#1f2d57" }}
                    >
                      Payment Information
                    </p>
                  </div>
                  <Field label="Method">
                    {paymentMeta ? (
                      <span style={{ color: paymentMeta.color, fontWeight: 700 }}>
                        {paymentMeta.label}
                      </span>
                    ) : (
                      "—"
                    )}
                  </Field>
                  <Field label="Sender Number">
                    {lead.sender_number ? (
                      <a
                        className="font-semibold text-[#1f2d57] underline"
                        href={`tel:${lead.sender_number}`}
                      >
                        {lead.sender_number}
                      </a>
                    ) : (
                      "—"
                    )}
                  </Field>
                  <Field label="Transaction ID">
                    {lead.transaction_id ? (
                      <code className="rounded bg-[#fbfcff] px-1.5 py-0.5 font-mono text-xs">
                        {lead.transaction_id}
                      </code>
                    ) : (
                      "—"
                    )}
                  </Field>
                  <Field label="Paid Amount">
                    <strong style={{ color: "#136a31" }}>{formatBdt(lead.paid_amount)}</strong>
                  </Field>
                  {lead.verified_by || lead.verification_note ? (
                    <div className="md:col-span-4 rounded-lg bg-white/70 p-2 text-xs text-[#5f739b]">
                      Verified by <strong>{lead.verified_by || "—"}</strong>
                      {lead.verification_note ? ` · ${lead.verification_note}` : ""}
                    </div>
                  ) : null}
                </div>
              ) : null}

              {lead.message ? (
                <div className="mt-3 rounded-lg border border-[#e2e9f5] bg-[#fbfcff] p-3 text-sm text-[#334164]">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#6e7b9a]">
                    Message
                  </p>
                  <p className="mt-1 whitespace-pre-line">{lead.message}</p>
                </div>
              ) : null}
            </article>
          );
        })}
      </section>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-[#ecf1fb] bg-[#fbfcff] p-2">
      <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#6e7b9a]">{label}</p>
      <div className="mt-0.5 text-sm text-[#1f2d57]">{children}</div>
    </div>
  );
}

function StatCard({
  label,
  value,
  accent,
}: {
  label: string;
  value: number | string;
  accent?: "amber" | "blue" | "green" | "gray" | "orange" | "sky";
}) {
  const tone =
    accent === "amber"
      ? "border-[#f0d97c] bg-[#fff7e1] text-[#8a6a00]"
      : accent === "blue"
        ? "border-[#bcd0ff] bg-[#e8f0ff] text-[#1f3eaa]"
        : accent === "green"
          ? "border-[#9ed7af] bg-[#e1f7e7] text-[#136a31]"
          : accent === "gray"
            ? "border-[#c8cee0] bg-[#eef0f6] text-[#5b6584]"
            : accent === "orange"
              ? "border-[#f7c79a] bg-[#fff1e7] text-[#a14a00]"
              : accent === "sky"
                ? "border-[#9bd6f0] bg-[#e6f7ff] text-[#0a5d8a]"
                : "border-[#dce5f5] bg-white text-[#1f2d57]";
  return (
    <div className={`rounded-2xl border p-4 shadow-sm ${tone}`}>
      <p className="text-xs uppercase tracking-[0.1em] opacity-80">{label}</p>
      <p className="mt-1 text-3xl font-extrabold">{value}</p>
    </div>
  );
}
