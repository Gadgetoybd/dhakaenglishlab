"use client";

import { trackGoogleAdsConversion } from "@/lib/google-ads-conversion";
import { useEffect, useState } from "react";

/**
 * Client form card for the IELTS Reading landing. Submits to
 * `POST /api/course-leads` and shows a success state afterwards. The same
 * card swaps to a thank-you panel after a successful submission.
 *
 * Includes an optional Payment Information section (bKash / Nagad / Upay /
 * Rocket) so students can submit their payment details (TrxID, sender number,
 * amount) at the same time. Admins verify the payment from the dashboard.
 */

type PaymentMethod = "bkash";

type FormState = {
  fullName: string;
  phone: string;
  email: string;
  currentLevel: string;
  targetBand: string;
  reason: string;
  message: string;
  paymentMethod: PaymentMethod | "";
  senderNumber: string;
  transactionId: string;
  paidAmount: string;
};

const INITIAL_STATE: FormState = {
  fullName: "",
  phone: "",
  email: "",
  currentLevel: "",
  targetBand: "",
  reason: "",
  message: "",
  paymentMethod: "",
  senderNumber: "",
  transactionId: "",
  paidAmount: "",
};

const LEVEL_OPTIONS = [
  "Beginner (নতুন)",
  "Elementary (Band 4–5)",
  "Intermediate (Band 5–6)",
  "Advanced (Band 6+)",
];

const BAND_OPTIONS = ["6.0", "6.5", "7.0", "7.5+"];

const REASON_OPTIONS = [
  "Higher Study Abroad",
  "Job / Immigration",
  "PR / Visa Application",
  "Personal Development",
  "অন্যান্য",
];

type PaymentOption = {
  value: PaymentMethod;
  label: string;
  hint: string;
  number: string;
  accent: string;
};

const PAYMENT_OPTIONS: PaymentOption[] = [
  {
    value: "bkash",
    label: "bKash",
    hint: "Send Money / Personal",
    number: "01727 028296",
    accent: "#e2136e",
  },
];

const COURSE_FEE_BDT = 2000;

type FormErrors = Partial<
  Record<
    "fullName" | "phone" | "paymentMethod" | "senderNumber" | "transactionId" | "paidAmount",
    boolean
  >
>;

type Props = {
  whatsappNumber: string;
  /** Full send_to value, e.g. AW-11303199437/bMn6CNLT6qgZEM3F5I0q */
  googleAdsLeadConversionSendTo?: string;
};

export default function IeltsReadingFormCard({
  whatsappNumber,
  googleAdsLeadConversionSendTo = "",
}: Props) {
  const [state, setState] = useState<FormState>(INITIAL_STATE);
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [includePayment, setIncludePayment] = useState(true);

  useEffect(() => {
    if (!success || !googleAdsLeadConversionSendTo.trim()) return;
    trackGoogleAdsConversion(googleAdsLeadConversionSendTo);
  }, [success, googleAdsLeadConversionSendTo]);

  const onChange =
    (key: keyof FormState) =>
    (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
      const value = event.target.value;
      setState((prev) => ({ ...prev, [key]: value }));
      if (errors[key as keyof FormErrors]) {
        setErrors((prev) => ({ ...prev, [key]: false }));
      }
    };

  const setPaymentMethod = (method: PaymentMethod) => {
    setState((prev) => ({ ...prev, paymentMethod: method }));
    if (errors.paymentMethod) setErrors((prev) => ({ ...prev, paymentMethod: false }));
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    const nextErrors: FormErrors = {};
    if (!state.fullName.trim()) nextErrors.fullName = true;
    if (!state.phone.trim() || state.phone.replace(/\D/g, "").length < 6) {
      nextErrors.phone = true;
    }

    if (includePayment) {
      if (!state.paymentMethod) nextErrors.paymentMethod = true;
      if (!state.senderNumber.trim() || state.senderNumber.replace(/\D/g, "").length < 6) {
        nextErrors.senderNumber = true;
      }
      if (!state.transactionId.trim()) nextErrors.transactionId = true;
      const amount = Number(state.paidAmount);
      if (!state.paidAmount.trim() || !Number.isFinite(amount) || amount <= 0) {
        nextErrors.paidAmount = true;
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/course-leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source: "ielts_reading",
          fullName: state.fullName.trim(),
          phone: state.phone.trim(),
          email: state.email.trim() || null,
          currentLevel: state.currentLevel || null,
          targetBand: state.targetBand || null,
          reason: state.reason || null,
          message: state.message.trim() || null,
          paymentMethod: includePayment ? state.paymentMethod || null : null,
          senderNumber: includePayment ? state.senderNumber.trim() || null : null,
          transactionId: includePayment ? state.transactionId.trim() || null : null,
          paidAmount: includePayment ? Number(state.paidAmount) || null : null,
        }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
      };
      if (!response.ok || !data.ok) {
        throw new Error(data.error || "Submission failed. Please try again.");
      }
      setSuccess(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Submission failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const waNumberFormatted = whatsappNumber.replace(/^\+?880?/, "0").trim();
  const waLink = `https://wa.me/${whatsappNumber.replace(/[^0-9]/g, "")}`;

  if (success) {
    return (
      <div className="form-card ielts-reveal ielts-reveal-d2 up">
        <div className="success-state">
          <div className="success-ring">✓</div>
          <h3>আবেদন সফল হয়েছে!</h3>
          <p>
            ধন্যবাদ! আমাদের টিম আপনার তথ্য
            {includePayment ? " ও Payment " : " "}
            যাচাই করে শীঘ্রই
            <br />
            WhatsApp-এ যোগাযোগ করবে।
          </p>
          <a href={waLink} target="_blank" rel="noopener noreferrer" className="wa-num">
            {waNumberFormatted || whatsappNumber}
          </a>
        </div>
      </div>
    );
  }

  const selectedPayment = PAYMENT_OPTIONS.find((option) => option.value === state.paymentMethod);

  return (
    <div className="form-card ielts-reveal ielts-reveal-d2">
      <div className="form-head">
        <div className="eyebrow">New Batch</div>
        <h3>Admission Form</h3>
        <p>ফর্মটি পূরণ করুন — আমরা শীঘ্রই যোগাযোগ করব।</p>
      </div>

      <form onSubmit={handleSubmit} noValidate>
        <div className="frow">
          <div className={`fgroup${errors.fullName ? " error" : ""}`}>
            <label htmlFor="il-name">পুরো নাম *</label>
            <input
              id="il-name"
              type="text"
              placeholder="আপনার নাম"
              value={state.fullName}
              onChange={onChange("fullName")}
              autoComplete="name"
              required
            />
          </div>
          <div className={`fgroup${errors.phone ? " error" : ""}`}>
            <label htmlFor="il-phone">মোবাইল *</label>
            <input
              id="il-phone"
              type="tel"
              placeholder="01XXXXXXXXX"
              value={state.phone}
              onChange={onChange("phone")}
              autoComplete="tel"
              required
            />
          </div>
        </div>

        <div className="fgroup">
          <label htmlFor="il-email">Email Address</label>
          <input
            id="il-email"
            type="email"
            placeholder="email@example.com"
            value={state.email}
            onChange={onChange("email")}
            autoComplete="email"
          />
        </div>

        <div className="frow">
          <div className="fgroup">
            <label htmlFor="il-level">বর্তমান স্তর</label>
            <select id="il-level" value={state.currentLevel} onChange={onChange("currentLevel")}>
              <option value="">— নির্বাচন করুন —</option>
              {LEVEL_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>
          <div className="fgroup">
            <label htmlFor="il-target">Target Band</label>
            <select id="il-target" value={state.targetBand} onChange={onChange("targetBand")}>
              <option value="">— নির্বাচন করুন —</option>
              {BAND_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="fgroup">
          <label htmlFor="il-reason">IELTS-এর কারণ</label>
          <select id="il-reason" value={state.reason} onChange={onChange("reason")}>
            <option value="">— নির্বাচন করুন —</option>
            {REASON_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>

        <div className="fgroup">
          <label htmlFor="il-msg">প্রশ্ন বা মন্তব্য</label>
          <textarea
            id="il-msg"
            rows={3}
            placeholder="কোনো প্রশ্ন থাকলে এখানে লিখুন..."
            value={state.message}
            onChange={onChange("message")}
          />
        </div>

        {/* PAYMENT SECTION */}
        <div className="payment-section">
          <div className="payment-toggle">
            <label className="payment-toggle-row">
              <input
                type="checkbox"
                checked={includePayment}
                onChange={(event) => setIncludePayment(event.target.checked)}
              />
              <span>
                <strong>এখনই Payment করছি</strong>
                <small>(Course Fee — ৳ {COURSE_FEE_BDT.toLocaleString("en-US")})</small>
              </span>
            </label>
            <p className="payment-toggle-help">
              পরে দিতে চাইলে এই অপশন বাদ দিন — আমরা WhatsApp-এ Payment instruction পাঠাবো।
            </p>
          </div>

          {includePayment ? (
            <>
              <div className="payment-instructions">
                <div className="pi-title">কীভাবে Payment করবেন</div>
                <ol>
                  <li>
                    নিচের যেকোনো একটি Mobile Banking-এ <strong>৳ {COURSE_FEE_BDT.toLocaleString("en-US")}</strong> Send Money করুন।
                  </li>
                  <li>
                    Method select করার পর নিচে দেখানো <strong>Receiver Number</strong> এ Send Money করুন।
                  </li>
                  <li>
                    Payment হলে যে <strong>Transaction ID (TrxID)</strong> পাবেন তা নিচের ফর্মে দিন।
                  </li>
                </ol>
              </div>

              <div className={`fgroup pay-method-group${errors.paymentMethod ? " error" : ""}`}>
                <label>Payment Method *</label>
                <div className="pay-method-grid">
                  {PAYMENT_OPTIONS.map((option) => {
                    const active = state.paymentMethod === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        className={`pay-method-card${active ? " active" : ""}`}
                        style={
                          active
                            ? ({ "--pay-accent": option.accent } as React.CSSProperties)
                            : undefined
                        }
                        onClick={() => setPaymentMethod(option.value)}
                        aria-pressed={active}
                      >
                        <span className="pm-name">{option.label}</span>
                        <span className="pm-hint">{option.hint}</span>
                      </button>
                    );
                  })}
                </div>
                {selectedPayment ? (
                  <p className="pay-method-detail">
                    {selectedPayment.label} Receiver Number:&nbsp;
                    <strong>{selectedPayment.number}</strong>
                  </p>
                ) : null}
              </div>

              <div className="frow">
                <div className={`fgroup${errors.senderNumber ? " error" : ""}`}>
                  <label htmlFor="il-sender">আপনার Sender Number *</label>
                  <input
                    id="il-sender"
                    type="tel"
                    placeholder="যে নম্বর থেকে পাঠিয়েছেন"
                    value={state.senderNumber}
                    onChange={onChange("senderNumber")}
                    autoComplete="off"
                  />
                </div>
                <div className={`fgroup${errors.transactionId ? " error" : ""}`}>
                  <label htmlFor="il-trx">Transaction ID *</label>
                  <input
                    id="il-trx"
                    type="text"
                    placeholder="TrxID / Reference"
                    value={state.transactionId}
                    onChange={onChange("transactionId")}
                    autoComplete="off"
                  />
                </div>
              </div>

              <div className={`fgroup${errors.paidAmount ? " error" : ""}`}>
                <label htmlFor="il-amount">Paid Amount (BDT) *</label>
                <input
                  id="il-amount"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  step={1}
                  placeholder={`${COURSE_FEE_BDT}`}
                  value={state.paidAmount}
                  onChange={onChange("paidAmount")}
                  autoComplete="off"
                />
              </div>
            </>
          ) : null}
        </div>

        <button type="submit" className="submit-btn" disabled={submitting}>
          <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
            <path d="M22 2L11 13M22 2L15 22l-4-9-9-4 20-7z" />
          </svg>
          {submitting
            ? "Submitting..."
            : includePayment
              ? "Payment সহ Admission নিশ্চিত করুন"
              : "Admission নিশ্চিত করুন"}
        </button>

        {error ? <div className="form-error" role="alert">{error}</div> : null}

        <p className="privacy-note">🔒 আপনার তথ্য সম্পূর্ণ গোপন ও নিরাপদ</p>
      </form>
    </div>
  );
}
