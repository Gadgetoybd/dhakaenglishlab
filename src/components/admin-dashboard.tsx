"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { skillTracksForDisplay } from "@/lib/skill-tracks";
import type {
  AdmissionApplication,
  AdmissionStatus,
  LiveCourse,
  NewsletterSubscriptionRecord,
  PaymentMethod,
  SeoSettings,
  SiteContent,
  StudentRegistrationRecord,
  TwitterCardType,
} from "@/lib/types";

type AdminDashboardProps = {
  initialContent: SiteContent;
};

type AdminView =
  | "dashboard"
  | "courses"
  | "admissions"
  | "student_registrations"
  | "newsletter"
  | "live_courses"
  | "settings";
type CourseSubView = "reading";
const ADMIN_ACTIVE_VIEW_STORAGE_KEY = "admin_active_view";
const ADMIN_ACTIVE_COURSE_SUB_VIEW_STORAGE_KEY = "admin_active_course_sub_view";

function normalizeSeoForSave(seo: {
  metaTitle: string;
  metaDescription: string;
  keywords: string;
  ogTitle: string;
  ogDescription: string;
  ogImageUrl: string;
  twitterCard: string;
}): SeoSettings {
  const twitterCard: TwitterCardType =
    seo.twitterCard === "summary" ? "summary" : "summary_large_image";
  return {
    metaTitle: seo.metaTitle.trim(),
    metaDescription: seo.metaDescription.trim(),
    keywords: seo.keywords
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean)
      .join(", "),
    ogTitle: seo.ogTitle.trim(),
    ogDescription: seo.ogDescription.trim(),
    ogImageUrl: seo.ogImageUrl.trim() || "/logo.png",
    twitterCard,
  };
}

const ADMISSION_PAYMENT_METHODS: PaymentMethod[] = ["bkash", "nagad", "upay", "rocket"];

function buildAdmissionFromForm(form: {
  admissionPaymentGuide: SiteContent["admission"]["paymentGuide"];
}): SiteContent["admission"] {
  const paymentGuide = { ...form.admissionPaymentGuide };
  for (const m of ADMISSION_PAYMENT_METHODS) {
    paymentGuide[m] = {
      title: form.admissionPaymentGuide[m].title.trim(),
      account: form.admissionPaymentGuide[m].account.trim(),
    };
  }
  return { paymentGuide };
}

function statusLabel(status: AdmissionStatus) {
  if (status === "payment_submitted") return "Payment Submitted";
  if (status === "payment_verified") return "Payment Verified";
  if (status === "admission_confirmed") return "Admission Confirmed";
  return "Rejected";
}

function formatMoney(value: number) {
  return new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency: "BDT",
    maximumFractionDigits: 0,
  }).format(value);
}

export default function AdminDashboard({ initialContent }: AdminDashboardProps) {
  const router = useRouter();
  const [activeView, setActiveView] = useState<AdminView>("dashboard");
  const [activeCourseSubView, setActiveCourseSubView] = useState<CourseSubView>("reading");
  const [status, setStatus] = useState("No changes yet.");
  const [admissionStatus, setAdmissionStatus] = useState("Loading admissions...");
  const [studentRegistrationStatus, setStudentRegistrationStatus] = useState(
    "Loading student registrations..."
  );
  const [newsletterStatus, setNewsletterStatus] = useState("Loading newsletter subscribers...");
  const [pdfStatus, setPdfStatus] = useState("");
  const [persistMergeStatus, setPersistMergeStatus] = useState("");
  const [smtpTestEmail, setSmtpTestEmail] = useState("");
  const [smtpTestStatus, setSmtpTestStatus] = useState("");
  const [isTestingSmtp, setIsTestingSmtp] = useState(false);
  const [isUploadingPdf, setIsUploadingPdf] = useState(false);
  const [busyReadingDeleteId, setBusyReadingDeleteId] = useState<string | null>(null);
  const [admissions, setAdmissions] = useState<AdmissionApplication[]>([]);
  const [studentRegistrations, setStudentRegistrations] = useState<StudentRegistrationRecord[]>([]);
  const [newsletterSubscriptions, setNewsletterSubscriptions] = useState<NewsletterSubscriptionRecord[]>([]);
  const [busyAdmissionId, setBusyAdmissionId] = useState<number | null>(null);
  const [busyStudentDeleteId, setBusyStudentDeleteId] = useState<number | null>(null);
  const [liveCourses, setLiveCourses] = useState<LiveCourse[]>([]);
  const [liveCourseStatus, setLiveCourseStatus] = useState("Loading live courses...");
  const [newLiveCourse, setNewLiveCourse] = useState({
    title: "",
    description: "",
    schedule_summary: "",
    price_bdt: "",
    meeting_link: "",
    sort_order: "0",
    is_published: false,
    accepting_admissions: true,
  });
  const [editingLiveCourse, setEditingLiveCourse] = useState<{
    id: number;
    title: string;
    description: string;
    schedule_summary: string;
    price_bdt: string;
    meeting_link: string;
    sort_order: string;
    is_published: boolean;
    accepting_admissions: boolean;
  } | null>(null);
  const initialReadingTests =
    initialContent.reading?.tests && initialContent.reading.tests.length
      ? initialContent.reading.tests.map((item) => ({ ...item }))
      : [
          {
            id: "test-1",
            title: "Test 1",
            pdfUrl:
              initialContent.reading?.pdfUrl ||
              "/reading-tests/cambridge-ielts-18-academic-reading-test-1.pdf",
          },
        ];
  const initialActiveTestId = initialContent.reading?.activeTestId || initialReadingTests[0]?.id;

  const [form, setForm] = useState({
    skillTracks: skillTracksForDisplay(initialContent.skillTracks).map((item) => item.trim()),
    readingTests: initialReadingTests,
    activeReadingTestId: initialActiveTestId,
    smtp: {
      host: initialContent.smtp?.host || "",
      port: initialContent.smtp?.port || "587",
      user: initialContent.smtp?.user || "",
      pass: initialContent.smtp?.pass || "",
      from: initialContent.smtp?.from || "",
      enabled: Boolean(initialContent.smtp?.enabled),
    },
    seo: {
      metaTitle: initialContent.seo?.metaTitle || initialContent.branding.pageTitle || "",
      metaDescription:
        initialContent.seo?.metaDescription || initialContent.branding.metaDescription || "",
      keywords: initialContent.seo?.keywords || "",
      ogTitle: initialContent.seo?.ogTitle ?? "",
      ogDescription: initialContent.seo?.ogDescription ?? "",
      ogImageUrl: initialContent.seo?.ogImageUrl || "/logo.png",
      twitterCard:
        initialContent.seo?.twitterCard === "summary" ? "summary" : "summary_large_image",
    },
    analytics: {
      googleTagManagerId: initialContent.analytics?.googleTagManagerId ?? "",
      googleAdsTagId: initialContent.analytics?.googleAdsTagId ?? "",
      googleAdsLeadConversionLabel:
        initialContent.analytics?.googleAdsLeadConversionLabel ?? "",
      googleSiteVerification: initialContent.analytics?.googleSiteVerification ?? "",
    },
    admissionPaymentGuide: {
      bkash: { ...initialContent.admission.paymentGuide.bkash },
      nagad: { ...initialContent.admission.paymentGuide.nagad },
      upay: { ...initialContent.admission.paymentGuide.upay },
      rocket: { ...initialContent.admission.paymentGuide.rocket },
    },
  });

  const stats = useMemo(() => {
    return {
      tracks: form.skillTracks.filter((item) => item.trim()).length,
    };
  }, [form]);

  const admissionStats = useMemo(() => {
    return {
      total: admissions.length,
      pending: admissions.filter((item) => item.status === "payment_submitted").length,
      confirmed: admissions.filter((item) => item.status === "admission_confirmed").length,
    };
  }, [admissions]);

  const overallReport = useMemo(() => {
    const verified = admissions.filter((item) => item.status === "payment_verified").length;
    const rejected = admissions.filter((item) => item.status === "rejected").length;
    const submitted = admissions.filter((item) => item.status === "payment_submitted").length;
    const totalPaid = admissions.reduce((sum, item) => sum + Number(item.paid_amount || 0), 0);
    const confirmedRevenue = admissions
      .filter((item) => item.status === "admission_confirmed")
      .reduce((sum, item) => sum + Number(item.paid_amount || 0), 0);

    const paymentMethods = ["bkash", "nagad", "upay", "rocket"] as const;
    const paymentBreakdown = paymentMethods.map((method) => {
      const count = admissions.filter((item) => item.payment_method === method).length;
      return { method, count };
    });

    const recentAdmissions = [...admissions].slice(0, 5);

    return {
      submitted,
      verified,
      rejected,
      totalPaid,
      confirmedRevenue,
      paymentBreakdown,
      recentAdmissions,
    };
  }, [admissions]);

  const loadAdmissions = async () => {
    try {
      const res = await fetch("/api/admissions", { method: "GET" });
      const data = (await res.json()) as {
        ok: boolean;
        admissions?: AdmissionApplication[];
        error?: string;
      };
      if (!res.ok || !data.ok || !data.admissions) {
        throw new Error(data.error || "Failed to load admissions.");
      }
      setAdmissions(data.admissions);
      setAdmissionStatus(`Loaded ${data.admissions.length} admission request(s).`);
    } catch (error) {
      setAdmissionStatus(error instanceof Error ? error.message : "Failed to load admissions.");
    }
  };

  const loadLiveCourses = async () => {
    try {
      const res = await fetch("/api/admin/live-courses", { method: "GET" });
      const data = (await res.json()) as { ok: boolean; courses?: LiveCourse[]; error?: string };
      if (!res.ok || !data.ok || !data.courses) {
        throw new Error(data.error || "Failed to load live courses.");
      }
      setLiveCourses(data.courses);
      setLiveCourseStatus(`Loaded ${data.courses.length} live course(s).`);
    } catch (error) {
      setLiveCourseStatus(error instanceof Error ? error.message : "Failed to load live courses.");
    }
  };

  const loadStudentRegistrations = async () => {
    try {
      const res = await fetch("/api/admin/students", { method: "GET" });
      const data = (await res.json()) as {
        ok: boolean;
        students?: StudentRegistrationRecord[];
        error?: string;
      };
      if (!res.ok || !data.ok || !data.students) {
        throw new Error(data.error || "Failed to load student registrations.");
      }
      setStudentRegistrations(data.students);
      setStudentRegistrationStatus(`Loaded ${data.students.length} student registration(s).`);
    } catch (error) {
      setStudentRegistrationStatus(
        error instanceof Error ? error.message : "Failed to load student registrations."
      );
    }
  };

  const loadNewsletterSubscriptions = async () => {
    try {
      const res = await fetch("/api/admin/newsletter", { method: "GET" });
      const data = (await res.json()) as {
        ok: boolean;
        subscriptions?: NewsletterSubscriptionRecord[];
        error?: string;
      };
      if (!res.ok || !data.ok || !data.subscriptions) {
        throw new Error(data.error || "Failed to load newsletter subscribers.");
      }
      setNewsletterSubscriptions(data.subscriptions);
      setNewsletterStatus(`Loaded ${data.subscriptions.length} newsletter subscriber(s).`);
    } catch (error) {
      setNewsletterStatus(
        error instanceof Error ? error.message : "Failed to load newsletter subscribers."
      );
    }
  };

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadAdmissions();
      void loadStudentRegistrations();
      void loadNewsletterSubscriptions();
      void loadLiveCourses();
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const savedView = window.localStorage.getItem(ADMIN_ACTIVE_VIEW_STORAGE_KEY);
      const validViews: AdminView[] = [
        "dashboard",
        "courses",
        "admissions",
        "student_registrations",
        "newsletter",
        "live_courses",
        "settings",
      ];
      if (savedView && validViews.includes(savedView as AdminView)) {
        setActiveView(savedView as AdminView);
      }

      const savedCourseSubView = window.localStorage.getItem(ADMIN_ACTIVE_COURSE_SUB_VIEW_STORAGE_KEY);
      const validCourseSubViews: CourseSubView[] = ["reading"];
      if (savedCourseSubView && validCourseSubViews.includes(savedCourseSubView as CourseSubView)) {
        setActiveCourseSubView(savedCourseSubView as CourseSubView);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    window.localStorage.setItem(ADMIN_ACTIVE_VIEW_STORAGE_KEY, activeView);
  }, [activeView]);

  useEffect(() => {
    window.localStorage.setItem(ADMIN_ACTIVE_COURSE_SUB_VIEW_STORAGE_KEY, activeCourseSubView);
  }, [activeCourseSubView]);

  const updateSkill = (index: number, value: string) => {
    setForm((prev) => ({
      ...prev,
      skillTracks: prev.skillTracks.map((track, idx) => (idx === index ? value : track)),
    }));
  };

  const addSkill = () => {
    setForm((prev) => ({ ...prev, skillTracks: [...prev.skillTracks, ""] }));
  };

  const removeSkill = (index: number) => {
    setForm((prev) => ({
      ...prev,
      skillTracks: prev.skillTracks.filter((_, idx) => idx !== index),
    }));
  };

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    try {
      const normalizedSkillTracks = skillTracksForDisplay(
        form.skillTracks.map((item) => item.trim()).filter(Boolean)
      );

      const content: SiteContent = {
        ...initialContent,
        skillTracks: normalizedSkillTracks.length ? normalizedSkillTracks : initialContent.skillTracks,
        smtp: {
          host: form.smtp.host.trim(),
          port: form.smtp.port.trim(),
          user: form.smtp.user.trim(),
          pass: form.smtp.pass,
          from: form.smtp.from.trim(),
          enabled: form.smtp.enabled,
        },
        seo: normalizeSeoForSave(form.seo),
        analytics: {
          googleTagManagerId: form.analytics.googleTagManagerId.trim().toUpperCase(),
          googleAdsTagId: form.analytics.googleAdsTagId.trim().toUpperCase(),
          googleAdsLeadConversionLabel: form.analytics.googleAdsLeadConversionLabel.trim(),
          googleSiteVerification: form.analytics.googleSiteVerification.trim(),
        },
        admission: buildAdmissionFromForm(form),
        reading: {
          pdfUrl:
            form.readingTests.find((item) => item.id === form.activeReadingTestId)?.pdfUrl ||
            form.readingTests[0]?.pdfUrl ||
            initialContent.reading?.pdfUrl ||
            "",
          activeTestId: form.activeReadingTestId,
          tests: form.readingTests.map((item) => ({
            id: item.id,
            title: item.title.trim() || "Untitled Test",
            pdfUrl: item.pdfUrl.trim(),
          })),
        },
      };

      const res = await fetch("/api/content", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });

      if (!res.ok) {
        throw new Error("Failed to save changes.");
      }

      setStatus(`Saved successfully at ${new Date().toLocaleTimeString()}`);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Save failed.");
    }
  };

  const onReadingPdfUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!form.activeReadingTestId) {
      setPdfStatus("Please add/select a test first.");
      event.target.value = "";
      return;
    }

    setIsUploadingPdf(true);
    setPdfStatus("Uploading PDF...");
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/admin/upload-reading-pdf", {
        method: "POST",
        body: formData,
      });
      const data = (await res.json()) as { ok: boolean; url?: string; error?: string };
      if (!res.ok || !data.ok || !data.url) {
        throw new Error(data.error || "Upload failed.");
      }

      setForm((prev) => ({
        ...prev,
        readingTests: prev.readingTests.map((item) =>
          item.id === prev.activeReadingTestId ? { ...item, pdfUrl: data.url! } : item
        ),
      }));
      setPdfStatus(`Upload complete: ${data.url}`);
    } catch (error) {
      setPdfStatus(error instanceof Error ? error.message : "Upload failed.");
    } finally {
      setIsUploadingPdf(false);
      event.target.value = "";
    }
  };

  const onAdmissionAction = async (id: number, nextStatus: AdmissionStatus) => {
    setBusyAdmissionId(id);
    setAdmissionStatus("Updating admission status...");
    try {
      const res = await fetch("/api/admissions", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id,
          status: nextStatus,
          verifiedBy: "Admin",
          verificationNote: `Updated from dashboard to ${nextStatus}.`,
        }),
      });
      const data = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Failed to update admission.");
      }
      setAdmissionStatus("Admission status updated.");
      await loadAdmissions();
    } catch (error) {
      setAdmissionStatus(error instanceof Error ? error.message : "Failed to update admission.");
    } finally {
      setBusyAdmissionId(null);
    }
  };

  const onLogout = async () => {
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  };

  const onPersistMergedSiteContent = async () => {
    setPersistMergeStatus("Saving merged site content to database…");
    try {
      const res = await fetch("/api/admin/site-content/persist-merge", { method: "POST" });
      const data = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Request failed.");
      }
      setPersistMergeStatus("Database updated. Refreshing…");
      router.refresh();
    } catch (error) {
      setPersistMergeStatus(error instanceof Error ? error.message : "Failed to persist.");
    }
  };

  const removeReadingTest = async (id: string) => {
    const target = form.readingTests.find((item) => item.id === id);
    if (!target) return;
    const confirmed = window.confirm(`Delete "${target.title}" permanently?`);
    if (!confirmed) return;

    const nextTests = form.readingTests.filter((item) => item.id !== id);
    const nextActive =
      form.activeReadingTestId === id ? nextTests[0]?.id || "" : form.activeReadingTestId;
    const nextActivePdfUrl =
      nextTests.find((item) => item.id === nextActive)?.pdfUrl || nextTests[0]?.pdfUrl || "";

    setBusyReadingDeleteId(id);
    setPdfStatus("Deleting test...");
    try {
      const normalizedSkillTracks = skillTracksForDisplay(
        form.skillTracks.map((item) => item.trim()).filter(Boolean)
      );
      const content: SiteContent = {
        ...initialContent,
        skillTracks: normalizedSkillTracks.length ? normalizedSkillTracks : initialContent.skillTracks,
        smtp: {
          host: form.smtp.host.trim(),
          port: form.smtp.port.trim(),
          user: form.smtp.user.trim(),
          pass: form.smtp.pass,
          from: form.smtp.from.trim(),
          enabled: form.smtp.enabled,
        },
        seo: normalizeSeoForSave(form.seo),
        analytics: {
          googleTagManagerId: form.analytics.googleTagManagerId.trim().toUpperCase(),
          googleAdsTagId: form.analytics.googleAdsTagId.trim().toUpperCase(),
          googleAdsLeadConversionLabel: form.analytics.googleAdsLeadConversionLabel.trim(),
          googleSiteVerification: form.analytics.googleSiteVerification.trim(),
        },
        admission: buildAdmissionFromForm(form),
        reading: {
          pdfUrl: nextActivePdfUrl,
          activeTestId: nextActive || undefined,
          tests: nextTests.map((item) => ({
            id: item.id,
            title: item.title.trim() || "Untitled Test",
            pdfUrl: item.pdfUrl.trim(),
          })),
        },
      };

      const res = await fetch("/api/content", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });
      const data = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Failed to delete reading test.");
      }

      setForm((prev) => ({
        ...prev,
        readingTests: nextTests,
        activeReadingTestId: nextActive,
      }));
      setStatus(`Deleted "${target.title}" successfully.`);
      setPdfStatus(nextTests.length ? "Test deleted." : "No reading tests available. Add a new test.");
    } catch (error) {
      setPdfStatus(error instanceof Error ? error.message : "Failed to delete reading test.");
    } finally {
      setBusyReadingDeleteId(null);
    }
  };

  const onSendSmtpTestEmail = async () => {
    if (!smtpTestEmail.trim()) {
      setSmtpTestStatus("Please enter a recipient email address.");
      return;
    }

    setIsTestingSmtp(true);
    setSmtpTestStatus("Sending test email...");
    try {
      const res = await fetch("/api/admin/test-smtp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ to: smtpTestEmail.trim(), smtpSettings: form.smtp }),
      });
      const data = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Failed to send test email.");
      }
      setSmtpTestStatus("Test email sent successfully.");
    } catch (error) {
      setSmtpTestStatus(error instanceof Error ? error.message : "Failed to send test email.");
    } finally {
      setIsTestingSmtp(false);
    }
  };

  const onDeleteStudentRegistration = async (id: number) => {
    const isConfirmed = window.confirm(
      "Are you sure you want to delete this student registration? This action cannot be undone."
    );
    if (!isConfirmed) return;

    setBusyStudentDeleteId(id);
    setStudentRegistrationStatus("Deleting student registration...");
    try {
      const res = await fetch("/api/admin/students", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      const data = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Failed to delete student registration.");
      }

      setStudentRegistrations((prev) => prev.filter((student) => student.id !== id));
      setStudentRegistrationStatus("Student registration deleted successfully.");
    } catch (error) {
      setStudentRegistrationStatus(
        error instanceof Error ? error.message : "Failed to delete student registration."
      );
    } finally {
      setBusyStudentDeleteId(null);
    }
  };

  const onCreateLiveCourse = async (event: React.FormEvent) => {
    event.preventDefault();
    setLiveCourseStatus("Saving...");
    try {
      const price = Number(newLiveCourse.price_bdt);
      if (!newLiveCourse.title.trim()) throw new Error("Title is required.");
      if (!Number.isFinite(price) || price < 0) throw new Error("Valid price (BDT) is required.");
      const res = await fetch("/api/admin/live-courses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newLiveCourse.title.trim(),
          description: newLiveCourse.description.trim(),
          schedule_summary: newLiveCourse.schedule_summary.trim(),
          price_bdt: price,
          meeting_link: newLiveCourse.meeting_link.trim(),
          sort_order: Number(newLiveCourse.sort_order) || 0,
          is_published: newLiveCourse.is_published,
          accepting_admissions: newLiveCourse.accepting_admissions,
        }),
      });
      const data = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !data.ok) throw new Error(data.error || "Failed to create live course.");
      setNewLiveCourse({
        title: "",
        description: "",
        schedule_summary: "",
        price_bdt: "",
        meeting_link: "",
        sort_order: "0",
        is_published: false,
        accepting_admissions: true,
      });
      await loadLiveCourses();
      setLiveCourseStatus("Live course created.");
    } catch (error) {
      setLiveCourseStatus(error instanceof Error ? error.message : "Create failed.");
    }
  };

  const onDeleteLiveCourse = async (id: number) => {
    if (!window.confirm("Delete this live course? Linked admissions keep history but lose the link.")) return;
    setLiveCourseStatus("Deleting...");
    try {
      const res = await fetch(`/api/admin/live-courses/${id}`, { method: "DELETE" });
      const data = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !data.ok) throw new Error(data.error || "Delete failed.");
      setEditingLiveCourse(null);
      await loadLiveCourses();
      setLiveCourseStatus("Live course deleted.");
    } catch (error) {
      setLiveCourseStatus(error instanceof Error ? error.message : "Delete failed.");
    }
  };

  const patchLiveCourse = async (id: number, patch: Record<string, unknown>) => {
    const res = await fetch(`/api/admin/live-courses/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    const data = (await res.json()) as { ok: boolean; error?: string };
    if (!res.ok || !data.ok) throw new Error(data.error || "Update failed.");
    await loadLiveCourses();
  };

  const quickPatchLiveCourse = async (id: number, patch: Record<string, unknown>) => {
    setLiveCourseStatus("Updating...");
    try {
      await patchLiveCourse(id, patch);
      setLiveCourseStatus("Saved.");
    } catch (error) {
      setLiveCourseStatus(error instanceof Error ? error.message : "Update failed.");
    }
  };

  const onSaveEditedLiveCourse = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!editingLiveCourse) return;
    setLiveCourseStatus("Saving...");
    try {
      const price = Number(editingLiveCourse.price_bdt);
      if (!editingLiveCourse.title.trim()) throw new Error("Title is required.");
      if (!Number.isFinite(price) || price < 0) throw new Error("Valid price (BDT) is required.");
      await patchLiveCourse(editingLiveCourse.id, {
        title: editingLiveCourse.title.trim(),
        description: editingLiveCourse.description.trim(),
        schedule_summary: editingLiveCourse.schedule_summary.trim(),
        price_bdt: price,
        meeting_link: editingLiveCourse.meeting_link.trim(),
        sort_order: Number(editingLiveCourse.sort_order) || 0,
        is_published: editingLiveCourse.is_published,
        accepting_admissions: editingLiveCourse.accepting_admissions,
      });
      setEditingLiveCourse(null);
      setLiveCourseStatus("Live course updated.");
    } catch (error) {
      setLiveCourseStatus(error instanceof Error ? error.message : "Update failed.");
    }
  };

  return (
    <div className="min-h-screen bg-[#eef2f9] text-[#1b2559]">
      <div className="flex min-h-screen lg:h-screen lg:overflow-hidden">
        <aside className="hidden w-72 shrink-0 bg-[#111a31] px-5 py-6 text-[#dbe7ff] lg:sticky lg:top-0 lg:block lg:h-screen lg:overflow-y-auto">
          <div className="mb-8 flex items-center gap-2">
            <div className="grid h-9 w-9 place-items-center rounded-lg bg-gradient-to-br from-[#5b7cfa] to-[#6f44f1] font-bold text-white">
              D
            </div>
            <div>
              <p className="text-lg font-bold text-white">Dhaka Admin</p>
              <p className="text-xs text-[#9db0d9]">Management Console</p>
            </div>
          </div>

          <p className="mb-3 text-[11px] uppercase tracking-[0.14em] text-[#8da2ce]">Menu</p>
          <div className="space-y-2 text-sm">
            <button
              type="button"
              onClick={() => setActiveView("dashboard")}
              className={`w-full cursor-pointer rounded-lg px-3 py-2 text-left ${
                activeView === "dashboard"
                  ? "bg-[#1b2949] font-medium text-white"
                  : "text-[#adc0e7] hover:bg-[#1a2745]"
              }`}
            >
              Dashboard
            </button>
            <div
              className={`rounded-lg px-3 py-2 ${
                activeView === "courses" ? "bg-[#1b2949]" : "hover:bg-[#1a2745]"
              }`}
            >
              <button
                type="button"
                onClick={() => setActiveView("courses")}
                className={`w-full cursor-pointer text-left ${
                  activeView === "courses" ? "font-medium text-white" : "text-[#adc0e7]"
                }`}
              >
                Course Manager
              </button>
              <div className="mt-2 pl-3">
                <button
                  type="button"
                  onClick={() => {
                    setActiveView("courses");
                    setActiveCourseSubView("reading");
                  }}
                  className={`w-full cursor-pointer rounded-md px-2 py-1 text-left text-xs ${
                    activeView === "courses" && activeCourseSubView === "reading"
                      ? "bg-[#2b3f69] text-white"
                      : "text-[#9bb0dc] hover:bg-[#203152]"
                  }`}
                >
                  Reading
                </button>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveView("live_courses")}
              className={`w-full cursor-pointer rounded-lg px-3 py-2 text-left ${
                activeView === "live_courses"
                  ? "bg-[#1b2949] font-medium text-white"
                  : "text-[#adc0e7] hover:bg-[#1a2745]"
              }`}
            >
              Live Courses
            </button>
            <Link
              href="/admin/mock-tests"
              className="block w-full rounded-lg px-3 py-2 text-left text-[#adc0e7] hover:bg-[#1a2745]"
            >
              Mock Test
            </Link>
            <Link
              href="/admin/course-leads"
              className="block w-full rounded-lg px-3 py-2 text-left text-[#adc0e7] hover:bg-[#1a2745]"
            >
              Course Leads
            </Link>
            <button
              type="button"
              onClick={() => setActiveView("student_registrations")}
              className={`w-full cursor-pointer rounded-lg px-3 py-2 text-left ${
                activeView === "student_registrations"
                  ? "bg-[#1b2949] font-medium text-white"
                  : "text-[#adc0e7] hover:bg-[#1a2745]"
              }`}
            >
              Student Registrations
            </button>
            <button
              type="button"
              onClick={() => setActiveView("newsletter")}
              className={`w-full cursor-pointer rounded-lg px-3 py-2 text-left ${
                activeView === "newsletter"
                  ? "bg-[#1b2949] font-medium text-white"
                  : "text-[#adc0e7] hover:bg-[#1a2745]"
              }`}
            >
              Newsletter Subscribers
            </button>
            <button
              type="button"
              onClick={() => setActiveView("admissions")}
              className={`w-full cursor-pointer rounded-lg px-3 py-2 text-left ${
                activeView === "admissions"
                  ? "bg-[#1b2949] font-medium text-white"
                  : "text-[#adc0e7] hover:bg-[#1a2745]"
              }`}
            >
              Admissions
            </button>
            <button
              type="button"
              onClick={() => setActiveView("settings")}
              className={`w-full cursor-pointer rounded-lg px-3 py-2 text-left ${
                activeView === "settings"
                  ? "bg-[#1b2949] font-medium text-white"
                  : "text-[#adc0e7] hover:bg-[#1a2745]"
              }`}
            >
              Settings
            </button>
          </div>

          <div className="mt-8 rounded-xl border border-[#2a3f6d] bg-[#162544] p-4">
            <p className="text-xs uppercase tracking-[0.12em] text-[#91a8d8]">Live Overview</p>
            <div className="mt-3 space-y-2 text-sm">
              <p>Skill Cards: {stats.tracks}</p>
              <p>Registered students: {studentRegistrations.length}</p>
              <p>Newsletter emails: {newsletterSubscriptions.length}</p>
              <p>Live courses: {liveCourses.length}</p>
              <p>Admissions: {admissionStats.total}</p>
              <p>Pending: {admissionStats.pending}</p>
              <p>Confirmed: {admissionStats.confirmed}</p>
            </div>
          </div>
        </aside>

        <div className="min-w-0 flex-1 lg:h-screen lg:overflow-y-auto">
          <header className="sticky top-0 z-30 shrink-0 border-b border-[#dde5f5] bg-white/95 backdrop-blur-md supports-[backdrop-filter]:bg-white/85">
            <div className="mx-auto flex w-full max-w-[1320px] flex-wrap items-center gap-3 px-4 py-3 md:flex-nowrap md:justify-between md:px-6 xl:px-8">
              <div className="flex w-full min-w-0 items-center rounded-xl border border-[#e1e7f5] bg-[#f8faff] px-3 md:max-w-md">
                <span className="text-[#8ea0c8]">⌕</span>
                <input
                  className="w-full min-w-0 bg-transparent px-2 py-2.5 text-sm outline-none"
                  placeholder="Type to search..."
                />
              </div>
              <div className="flex w-full flex-wrap items-center justify-end gap-2 md:ml-4 md:w-auto md:flex-nowrap">
                <button
                  type="button"
                  onClick={onLogout}
                  className="cursor-pointer rounded-lg border border-[#d9e3f7] bg-white px-3 py-2 text-sm font-medium"
                >
                  Logout
                </button>
                <Link
                  href="/"
                  className="rounded-lg border border-[#d9e3f7] bg-white px-3 py-2 text-sm font-medium"
                >
                  View Site
                </Link>
                <Link
                  href="/admin/mock-tests"
                  className="rounded-lg border border-[#d9e3f7] bg-white px-3 py-2 text-sm font-medium"
                >
                  Mock Test
                </Link>
                <Link
                  href="/admin/course-leads"
                  className="rounded-lg border border-[#d9e3f7] bg-white px-3 py-2 text-sm font-medium"
                >
                  Course Leads
                </Link>
              </div>
            </div>
          </header>

          <main className="mx-auto w-full max-w-[1320px] space-y-6 p-4 md:p-6 xl:p-8">
            <section className="flex gap-2 overflow-x-auto pb-1 lg:hidden">
              <button
                type="button"
                onClick={() => setActiveView("dashboard")}
                className={`shrink-0 cursor-pointer rounded-full px-3 py-1.5 text-sm ${
                  activeView === "dashboard"
                    ? "bg-[#1f2d57] text-white"
                    : "border border-[#d8e2f5] bg-white text-[#1f2d57]"
                }`}
              >
                Dashboard
              </button>
              <button
                type="button"
                onClick={() => setActiveView("courses")}
                className={`shrink-0 cursor-pointer rounded-full px-3 py-1.5 text-sm ${
                  activeView === "courses"
                    ? "bg-[#1f2d57] text-white"
                    : "border border-[#d8e2f5] bg-white text-[#1f2d57]"
                }`}
              >
                Course Manager
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveView("courses");
                  setActiveCourseSubView("reading");
                }}
                className={`shrink-0 cursor-pointer rounded-full px-3 py-1.5 text-sm ${
                  activeView === "courses" && activeCourseSubView === "reading"
                    ? "bg-[#314b8f] text-white"
                    : "border border-[#d8e2f5] bg-white text-[#1f2d57]"
                }`}
              >
                Reading
              </button>
              <button
                type="button"
                onClick={() => setActiveView("live_courses")}
                className={`shrink-0 cursor-pointer rounded-full px-3 py-1.5 text-sm ${
                  activeView === "live_courses"
                    ? "bg-[#1f2d57] text-white"
                    : "border border-[#d8e2f5] bg-white text-[#1f2d57]"
                }`}
              >
                Live Courses
              </button>
              <Link
                href="/admin/mock-tests"
                className="shrink-0 cursor-pointer rounded-full border border-[#d8e2f5] bg-white px-3 py-1.5 text-sm text-[#1f2d57]"
              >
                Mock Test
              </Link>
              <Link
                href="/admin/course-leads"
                className="shrink-0 cursor-pointer rounded-full border border-[#d8e2f5] bg-white px-3 py-1.5 text-sm text-[#1f2d57]"
              >
                Course Leads
              </Link>
              <button
                type="button"
                onClick={() => setActiveView("student_registrations")}
                className={`shrink-0 cursor-pointer rounded-full px-3 py-1.5 text-sm ${
                  activeView === "student_registrations"
                    ? "bg-[#1f2d57] text-white"
                    : "border border-[#d8e2f5] bg-white text-[#1f2d57]"
                }`}
              >
                Student Registrations
              </button>
              <button
                type="button"
                onClick={() => setActiveView("newsletter")}
                className={`shrink-0 cursor-pointer rounded-full px-3 py-1.5 text-sm ${
                  activeView === "newsletter"
                    ? "bg-[#1f2d57] text-white"
                    : "border border-[#d8e2f5] bg-white text-[#1f2d57]"
                }`}
              >
                Newsletter
              </button>
              <button
                type="button"
                onClick={() => setActiveView("admissions")}
                className={`shrink-0 cursor-pointer rounded-full px-3 py-1.5 text-sm ${
                  activeView === "admissions"
                    ? "bg-[#1f2d57] text-white"
                    : "border border-[#d8e2f5] bg-white text-[#1f2d57]"
                }`}
              >
                Admissions
              </button>
              <button
                type="button"
                onClick={() => setActiveView("settings")}
                className={`shrink-0 cursor-pointer rounded-full px-3 py-1.5 text-sm ${
                  activeView === "settings"
                    ? "bg-[#1f2d57] text-white"
                    : "border border-[#d8e2f5] bg-white text-[#1f2d57]"
                }`}
              >
                Settings
              </button>
            </section>

            <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <article className="rounded-2xl border border-[#e0e7f6] bg-white p-4 shadow-sm">
                <p className="text-sm text-[#7b8db5]">Skill Cards</p>
                <p className="mt-2 text-2xl font-bold">{stats.tracks}</p>
              </article>
              <article className="rounded-2xl border border-[#e0e7f6] bg-white p-4 shadow-sm">
                <p className="text-sm text-[#7b8db5]">Total Admissions</p>
                <p className="mt-2 text-2xl font-bold">{admissionStats.total}</p>
              </article>
              <article className="rounded-2xl border border-[#e0e7f6] bg-white p-4 shadow-sm">
                <p className="text-sm text-[#7b8db5]">Pending Verification</p>
                <p className="mt-2 text-2xl font-bold">{admissionStats.pending}</p>
              </article>
              <article className="rounded-2xl border border-[#e0e7f6] bg-white p-4 shadow-sm">
                <p className="text-sm text-[#7b8db5]">Confirmed Admission</p>
                <p className="mt-2 text-2xl font-bold">{admissionStats.confirmed}</p>
              </article>
            </section>

            {activeView === "dashboard" && (
              <section className="rounded-2xl border border-[#c8d6f5] bg-gradient-to-r from-[#f4f7ff] via-white to-[#f8f6ff] p-5 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h2 className="text-lg font-semibold text-[#1f2d57]">Mock test</h2>
                    <p className="mt-1 text-sm text-[#6e7b9a]">
                      Reading, Listening, Writing, and Speaking — open the overview for full descriptions. Edit
                      reading content in the builder. Students use the public{" "}
                      <Link href="/mock-tests" className="font-medium text-[#1f2d57] underline">
                        mock test
                      </Link>{" "}
                      page.
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-2">
                    <Link
                      href="/admin/mock-tests"
                      className="rounded-full border border-[#d8e2f5] bg-white px-4 py-2.5 text-sm font-semibold text-[#1f2d57]"
                    >
                      Overview
                    </Link>
                    <Link
                      href="/admin/mock-tests/reading"
                      className="rounded-full bg-[#1f2d57] px-4 py-2.5 text-sm font-semibold !text-white"
                    >
                      Reading builder
                    </Link>
                  </div>
                </div>
              </section>
            )}

            {activeView === "live_courses" && (
              <div className="space-y-4">
                <div className="rounded-2xl border border-[#dce5f5] bg-white p-5 shadow-sm">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-lg font-semibold">Live Courses</h2>
                    <button
                      type="button"
                      onClick={() => void loadLiveCourses()}
                      className="cursor-pointer rounded-full border border-[#d8e2f5] px-4 py-2 text-sm"
                    >
                      Refresh
                    </button>
                  </div>
                  <p className="text-sm text-[#6e7b9a]">{liveCourseStatus}</p>

                  <form onSubmit={onCreateLiveCourse} className="mt-4 grid gap-3 md:grid-cols-2">
                    <label className="grid gap-1 text-sm md:col-span-2">
                      <span>Title</span>
                      <input
                        value={newLiveCourse.title}
                        onChange={(e) => setNewLiveCourse((p) => ({ ...p, title: e.target.value }))}
                        className="rounded-xl border border-[#d8e2f5] px-3 py-2"
                        placeholder="e.g. IELTS Live Weekend Batch"
                        required
                      />
                    </label>
                    <label className="grid gap-1 text-sm md:col-span-2">
                      <span>Description</span>
                      <textarea
                        value={newLiveCourse.description}
                        onChange={(e) => setNewLiveCourse((p) => ({ ...p, description: e.target.value }))}
                        className="min-h-20 rounded-xl border border-[#d8e2f5] px-3 py-2"
                        placeholder="What students will learn"
                      />
                    </label>
                    <label className="grid gap-1 text-sm md:col-span-2">
                      <span>Schedule</span>
                      <input
                        value={newLiveCourse.schedule_summary}
                        onChange={(e) => setNewLiveCourse((p) => ({ ...p, schedule_summary: e.target.value }))}
                        className="rounded-xl border border-[#d8e2f5] px-3 py-2"
                        placeholder="e.g. Fri–Sun 7:00 PM (BD time)"
                      />
                    </label>
                    <label className="grid gap-1 text-sm">
                      <span>Fee (BDT)</span>
                      <input
                        type="number"
                        min="0"
                        step="1"
                        value={newLiveCourse.price_bdt}
                        onChange={(e) => setNewLiveCourse((p) => ({ ...p, price_bdt: e.target.value }))}
                        className="rounded-xl border border-[#d8e2f5] px-3 py-2"
                        placeholder="0"
                      />
                    </label>
                    <label className="grid gap-1 text-sm">
                      <span>Sort order</span>
                      <input
                        type="number"
                        value={newLiveCourse.sort_order}
                        onChange={(e) => setNewLiveCourse((p) => ({ ...p, sort_order: e.target.value }))}
                        className="rounded-xl border border-[#d8e2f5] px-3 py-2"
                      />
                    </label>
                    <label className="grid gap-1 text-sm md:col-span-2">
                      <span>Meeting link (Zoom/Google Meet)</span>
                      <input
                        value={newLiveCourse.meeting_link}
                        onChange={(e) => setNewLiveCourse((p) => ({ ...p, meeting_link: e.target.value }))}
                        className="rounded-xl border border-[#d8e2f5] px-3 py-2"
                        placeholder="https://..."
                      />
                    </label>
                    <label className="flex items-center gap-2 text-sm md:col-span-2">
                      <input
                        type="checkbox"
                        checked={newLiveCourse.is_published}
                        onChange={(e) => setNewLiveCourse((p) => ({ ...p, is_published: e.target.checked }))}
                      />
                      Published on website
                    </label>
                    <label className="flex items-center gap-2 text-sm md:col-span-2">
                      <input
                        type="checkbox"
                        checked={newLiveCourse.accepting_admissions}
                        onChange={(e) =>
                          setNewLiveCourse((p) => ({ ...p, accepting_admissions: e.target.checked }))
                        }
                      />
                      Accepting admissions
                    </label>
                    <div className="md:col-span-2">
                      <button
                        type="submit"
                        className="cursor-pointer rounded-full bg-[#1f2d57] px-5 py-2.5 font-semibold text-white"
                      >
                        Add live course
                      </button>
                    </div>
                  </form>
                </div>

                {editingLiveCourse ? (
                  <form
                    onSubmit={onSaveEditedLiveCourse}
                    className="rounded-2xl border border-[#bcd0f8] bg-[#f6f9ff] p-5 shadow-sm"
                  >
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <h3 className="text-lg font-semibold">Edit course #{editingLiveCourse.id}</h3>
                      <button
                        type="button"
                        onClick={() => setEditingLiveCourse(null)}
                        className="cursor-pointer rounded-full border border-[#d8e2f5] bg-white px-3 py-1.5 text-sm"
                      >
                        Cancel
                      </button>
                    </div>
                    <div className="grid gap-3 md:grid-cols-2">
                      <label className="grid gap-1 text-sm md:col-span-2">
                        <span>Title</span>
                        <input
                          value={editingLiveCourse.title}
                          onChange={(e) =>
                            setEditingLiveCourse((p) => (p ? { ...p, title: e.target.value } : p))
                          }
                          className="rounded-xl border border-[#d8e2f5] px-3 py-2"
                          required
                        />
                      </label>
                      <label className="grid gap-1 text-sm md:col-span-2">
                        <span>Description</span>
                        <textarea
                          value={editingLiveCourse.description}
                          onChange={(e) =>
                            setEditingLiveCourse((p) => (p ? { ...p, description: e.target.value } : p))
                          }
                          className="min-h-20 rounded-xl border border-[#d8e2f5] px-3 py-2"
                        />
                      </label>
                      <label className="grid gap-1 text-sm md:col-span-2">
                        <span>Schedule</span>
                        <input
                          value={editingLiveCourse.schedule_summary}
                          onChange={(e) =>
                            setEditingLiveCourse((p) => (p ? { ...p, schedule_summary: e.target.value } : p))
                          }
                          className="rounded-xl border border-[#d8e2f5] px-3 py-2"
                        />
                      </label>
                      <label className="grid gap-1 text-sm">
                        <span>Fee (BDT)</span>
                        <input
                          type="number"
                          min="0"
                          value={editingLiveCourse.price_bdt}
                          onChange={(e) =>
                            setEditingLiveCourse((p) => (p ? { ...p, price_bdt: e.target.value } : p))
                          }
                          className="rounded-xl border border-[#d8e2f5] px-3 py-2"
                        />
                      </label>
                      <label className="grid gap-1 text-sm">
                        <span>Sort order</span>
                        <input
                          type="number"
                          value={editingLiveCourse.sort_order}
                          onChange={(e) =>
                            setEditingLiveCourse((p) => (p ? { ...p, sort_order: e.target.value } : p))
                          }
                          className="rounded-xl border border-[#d8e2f5] px-3 py-2"
                        />
                      </label>
                      <label className="grid gap-1 text-sm md:col-span-2">
                        <span>Meeting link</span>
                        <input
                          value={editingLiveCourse.meeting_link}
                          onChange={(e) =>
                            setEditingLiveCourse((p) => (p ? { ...p, meeting_link: e.target.value } : p))
                          }
                          className="rounded-xl border border-[#d8e2f5] px-3 py-2"
                        />
                      </label>
                      <label className="flex items-center gap-2 text-sm md:col-span-2">
                        <input
                          type="checkbox"
                          checked={editingLiveCourse.is_published}
                          onChange={(e) =>
                            setEditingLiveCourse((p) => (p ? { ...p, is_published: e.target.checked } : p))
                          }
                        />
                        Published
                      </label>
                      <label className="flex items-center gap-2 text-sm md:col-span-2">
                        <input
                          type="checkbox"
                          checked={editingLiveCourse.accepting_admissions}
                          onChange={(e) =>
                            setEditingLiveCourse((p) =>
                              p ? { ...p, accepting_admissions: e.target.checked } : p
                            )
                          }
                        />
                        Accepting admissions
                      </label>
                      <div className="md:col-span-2">
                        <button
                          type="submit"
                          className="cursor-pointer rounded-full bg-[#1f2d57] px-5 py-2.5 font-semibold text-white"
                        >
                          Save changes
                        </button>
                      </div>
                    </div>
                  </form>
                ) : null}

                <div className="space-y-3">
                  {liveCourses.length === 0 ? (
                    <p className="rounded-2xl border border-dashed border-[#d8e2f5] bg-white p-6 text-sm text-[#6e7b9a]">
                      No live courses yet. Create one above to show it on the website.
                    </p>
                  ) : (
                    liveCourses.map((c) => (
                      <article
                        key={c.id}
                        className="rounded-2xl border border-[#dce5f5] bg-white p-4 shadow-sm"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <h3 className="font-semibold text-[#1f2d57]">{c.title}</h3>
                            <p className="mt-1 text-sm text-[#6e7b9a]">
                              {formatMoney(Number(c.price_bdt))} · Sort {c.sort_order}
                            </p>
                            {c.schedule_summary ? (
                              <p className="mt-1 text-sm text-[#334164]">{c.schedule_summary}</p>
                            ) : null}
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                setEditingLiveCourse({
                                  id: c.id,
                                  title: c.title,
                                  description: c.description,
                                  schedule_summary: c.schedule_summary,
                                  price_bdt: String(c.price_bdt),
                                  meeting_link: c.meeting_link,
                                  sort_order: String(c.sort_order),
                                  is_published: c.is_published,
                                  accepting_admissions: c.accepting_admissions,
                                })
                              }
                              className="cursor-pointer rounded-full border border-[#d8e2f5] px-3 py-1.5 text-sm"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => void onDeleteLiveCourse(c.id)}
                              className="cursor-pointer rounded-full border border-[#f1c3c3] bg-[#fff6f6] px-3 py-1.5 text-sm text-[#9b2f2f]"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                        <div className="mt-3 flex flex-wrap gap-4 text-sm">
                          <label className="flex cursor-pointer items-center gap-2">
                            <input
                              type="checkbox"
                              checked={c.is_published}
                              onChange={(e) => void quickPatchLiveCourse(c.id, { is_published: e.target.checked })}
                            />
                            Published
                          </label>
                          <label className="flex cursor-pointer items-center gap-2">
                            <input
                              type="checkbox"
                              checked={c.accepting_admissions}
                              onChange={(e) =>
                                void quickPatchLiveCourse(c.id, {
                                  accepting_admissions: e.target.checked,
                                })
                              }
                            />
                            Accepting admissions
                          </label>
                        </div>
                      </article>
                    ))
                  )}
                </div>
              </div>
            )}

            {activeView === "dashboard" && (
              <section className="grid gap-6 xl:grid-cols-[1.1fr_1fr]">
                <div className="rounded-2xl border border-[#dce5f5] bg-white p-5 shadow-sm">
                  <div className="mb-4 flex items-center justify-between">
                    <h3 className="text-lg font-semibold">Overall Report</h3>
                    <span className="rounded-full bg-[#eef3ff] px-3 py-1 text-xs font-medium text-[#3d4f7a]">
                      Live
                    </span>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <article className="rounded-xl border border-[#e1e8f7] bg-[#f8fbff] p-3">
                      <p className="text-xs text-[#7285ad]">Payment Submitted</p>
                      <p className="mt-1 text-xl font-bold">{overallReport.submitted}</p>
                    </article>
                    <article className="rounded-xl border border-[#e1e8f7] bg-[#f8fbff] p-3">
                      <p className="text-xs text-[#7285ad]">Payment Verified</p>
                      <p className="mt-1 text-xl font-bold">{overallReport.verified}</p>
                    </article>
                    <article className="rounded-xl border border-[#e1e8f7] bg-[#f8fbff] p-3">
                      <p className="text-xs text-[#7285ad]">Rejected</p>
                      <p className="mt-1 text-xl font-bold">{overallReport.rejected}</p>
                    </article>
                    <article className="rounded-xl border border-[#e1e8f7] bg-[#f8fbff] p-3">
                      <p className="text-xs text-[#7285ad]">Total Paid (All Requests)</p>
                      <p className="mt-1 text-xl font-bold">{formatMoney(overallReport.totalPaid)}</p>
                    </article>
                  </div>

                  <div className="mt-4 rounded-xl border border-[#e1e8f7] p-3">
                    <p className="text-xs text-[#7285ad]">Confirmed Revenue</p>
                    <p className="mt-1 text-2xl font-bold text-[#1f2d57]">
                      {formatMoney(overallReport.confirmedRevenue)}
                    </p>
                  </div>
                </div>

                <div className="rounded-2xl border border-[#dce5f5] bg-white p-5 shadow-sm">
                  <h3 className="mb-4 text-lg font-semibold">Payment Method Breakdown</h3>
                  <div className="space-y-3">
                    {overallReport.paymentBreakdown.map((item) => {
                      const percent =
                        admissionStats.total > 0
                          ? Math.round((item.count / admissionStats.total) * 100)
                          : 0;
                      return (
                        <div key={item.method}>
                          <div className="mb-1 flex items-center justify-between text-sm">
                            <span className="font-medium uppercase text-[#31456f]">{item.method}</span>
                            <span className="text-[#64779f]">
                              {item.count} ({percent}%)
                            </span>
                          </div>
                          <div className="h-2 overflow-hidden rounded-full bg-[#e8eefb]">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-[#4d6ff7] to-[#6c48f1]"
                              style={{ width: `${percent}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </section>
            )}

            {activeView === "dashboard" && (
              <section className="rounded-2xl border border-[#dce5f5] bg-white p-5 shadow-sm">
                <h3 className="mb-4 text-lg font-semibold">Recent Admissions</h3>
                {overallReport.recentAdmissions.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-[#d8e2f5] p-4 text-sm text-[#6e7b9a]">
                    No admission requests yet.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {overallReport.recentAdmissions.map((item) => (
                      <article
                        key={`recent-${item.id}`}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#e4ecfb] px-3 py-2.5"
                      >
                        <div>
                          <p className="font-medium">
                            #{item.id} - {item.student_name}
                          </p>
                          <p className="text-sm text-[#6b7da2]">
                            {item.course_name} | {item.payment_method} | {formatMoney(Number(item.paid_amount))}
                          </p>
                        </div>
                        <span className="rounded-full bg-[#eef3ff] px-2.5 py-1 text-xs font-semibold">
                          {statusLabel(item.status)}
                        </span>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            )}

            <section className="space-y-6">
              {(activeView === "dashboard" || activeView === "courses" || activeView === "settings") && (
                <form onSubmit={onSubmit} className="space-y-4">
                {(activeView === "dashboard" || activeView === "courses") && (
                  <div className="space-y-4">
                <div className="rounded-2xl border border-[#dce5f5] bg-white p-5 shadow-sm">
                  <div className="mb-3 flex items-center justify-between">
                    <div>
                      <h2 className="text-lg font-semibold">
                        {activeView === "courses"
                          ? `Course Manager / ${activeCourseSubView === "reading" ? "Reading" : "Reading"}`
                          : "Course Manager"}
                      </h2>
                      <p className="text-sm text-[#6e7b9a]">
                        {activeView === "courses"
                          ? "Skill tracks plus Reading PDF tests. Use the sidebar Reading item for PDF tools."
                          : "Homepage skill cards. Open Course Manager in the menu for Reading PDF tools."}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={addSkill}
                      className="cursor-pointer rounded-full border border-[#d8e2f5] px-3 py-1.5 text-sm font-medium"
                    >
                      + Add Course
                    </button>
                  </div>
                  <div className="space-y-2">
                    {form.skillTracks.map((track, index) => (
                      <div key={`skill-${index}`} className="flex items-center gap-2">
                        <input
                          value={track}
                          onChange={(event) => updateSkill(index, event.target.value)}
                          className="w-full rounded-xl border border-[#d8e2f5] px-3 py-2"
                          placeholder={`Course ${index + 1}`}
                        />
                        <button
                          type="button"
                          onClick={() => removeSkill(index)}
                          className="cursor-pointer rounded-lg border border-[#f0c9c9] px-3 py-2 text-sm text-[#a33b3b]"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {activeView === "courses" && activeCourseSubView === "reading" ? (
                <div className="rounded-2xl border border-[#dce5f5] bg-white p-5 shadow-sm">
                  <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="text-lg font-semibold">Reading PDF Manager</h2>
                      <p className="text-sm text-[#6e7b9a]">
                        Manage tests in a clean list view and control the active test from one place.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => router.push("/admin/reading/new")}
                      className="cursor-pointer rounded-full border border-[#d8e2f5] bg-[#f8fbff] px-4 py-2 text-sm font-medium"
                    >
                      + Add Test
                    </button>
                  </div>

                  <div className="mb-4 grid gap-3 sm:grid-cols-3">
                    <article className="rounded-xl border border-[#e3ebfa] bg-[#f8fbff] p-3">
                      <p className="text-xs text-[#6e7b9a]">Total Tests</p>
                      <p className="mt-1 text-xl font-bold">{form.readingTests.length}</p>
                    </article>
                    <article className="rounded-xl border border-[#e3ebfa] bg-[#f8fbff] p-3">
                      <p className="text-xs text-[#6e7b9a]">Active Test</p>
                      <p className="mt-1 truncate text-sm font-semibold text-[#243962]">
                        {form.readingTests.find((item) => item.id === form.activeReadingTestId)?.title ||
                          "Not selected"}
                      </p>
                    </article>
                    <article className="rounded-xl border border-[#e3ebfa] bg-[#f8fbff] p-3">
                      <p className="text-xs text-[#6e7b9a]">Active PDF</p>
                      <p className="mt-1 text-sm font-semibold text-[#243962]">
                        {form.readingTests.find((item) => item.id === form.activeReadingTestId)?.pdfUrl
                          ? "Connected"
                          : "Missing"}
                      </p>
                    </article>
                  </div>

                  <div className="mb-3 flex flex-wrap items-end gap-3 rounded-xl border border-[#e3ebfa] bg-[#fbfcff] p-3">
                    <div className="min-w-56 flex-1">
                      <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-[#6e7b9a]">
                        Select Active Test
                      </label>
                      <select
                        value={form.activeReadingTestId || ""}
                        onChange={(event) =>
                          setForm((prev) => ({ ...prev, activeReadingTestId: event.target.value }))
                        }
                        disabled={form.readingTests.length === 0}
                        className="w-full rounded-xl border border-[#d8e2f5] px-3 py-2 text-sm"
                      >
                        {form.readingTests.length === 0 ? (
                          <option value="">No tests yet</option>
                        ) : null}
                        {form.readingTests.map((test) => (
                          <option key={test.id} value={test.id}>
                            {test.title}
                          </option>
                        ))}
                      </select>
                    </div>
                    <label className="inline-flex cursor-pointer items-center rounded-full border border-[#d8e2f5] bg-white px-4 py-2 text-sm font-medium">
                      {isUploadingPdf ? "Uploading..." : "Upload PDF"}
                      <input
                        type="file"
                        accept="application/pdf"
                        className="hidden"
                        onChange={onReadingPdfUpload}
                        disabled={isUploadingPdf || form.readingTests.length === 0}
                      />
                    </label>
                    {form.readingTests.find((item) => item.id === form.activeReadingTestId)?.pdfUrl ? (
                      <a
                        href={form.readingTests.find((item) => item.id === form.activeReadingTestId)?.pdfUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex rounded-full border border-[#d8e2f5] bg-white px-4 py-2 text-sm"
                      >
                        Open Active PDF
                      </a>
                    ) : null}
                  </div>
                  <p className="mb-3 text-sm text-[#6e7b9a]">{pdfStatus}</p>

                  <div className="space-y-2">
                    {form.readingTests.length === 0 ? (
                      <p className="rounded-xl border border-dashed border-[#d8e2f5] bg-white p-4 text-sm text-[#6e7b9a]">
                        No reading tests available. Click &quot;+ Add Test&quot; to create one.
                      </p>
                    ) : null}
                    {form.readingTests.map((test, index) => {
                      const isActive = test.id === form.activeReadingTestId;
                      return (
                        <article
                          key={test.id}
                          className={`w-full min-w-0 rounded-xl border p-3 ${
                            isActive ? "border-[#bcd0f8] bg-[#f6f9ff]" : "border-[#e5ecfb] bg-white"
                          }`}
                        >
                          <div className="flex flex-col gap-3 lg:grid lg:grid-cols-[auto_minmax(0,1fr)_minmax(0,1.2fr)_auto] lg:items-center lg:gap-3">
                            <div className="flex items-center gap-2">
                              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#e8efff] text-xs font-bold text-[#1f2d57]">
                                {index + 1}
                              </span>
                              <span
                                className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                                  isActive ? "bg-[#dbe8ff] text-[#24417d]" : "bg-[#eef2fa] text-[#62779e]"
                                }`}
                              >
                                {isActive ? "Active" : "Inactive"}
                              </span>
                            </div>
                            <div className="min-w-0 rounded-xl border border-[#d8e2f5] bg-white px-3 py-2 text-sm font-medium text-[#1f2d57]">
                              <span className="line-clamp-2 lg:truncate lg:whitespace-nowrap">
                                {test.title || "Untitled Test"}
                              </span>
                            </div>
                            <div className="min-w-0 rounded-xl border border-[#d8e2f5] bg-white px-3 py-2 text-sm text-[#5e739c]">
                              <span className="break-all lg:truncate lg:break-normal lg:whitespace-nowrap">
                                {test.pdfUrl || "No PDF URL added yet"}
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center gap-2 lg:flex-nowrap lg:justify-end">
                              <button
                                type="button"
                                onClick={() => router.push(`/admin/reading/${test.id}`)}
                                className="cursor-pointer rounded-lg border border-[#d8e2f5] px-2.5 py-1 text-xs font-medium"
                              >
                                ⋯ Edit
                              </button>
                              {!isActive ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setForm((prev) => ({ ...prev, activeReadingTestId: test.id }))
                                  }
                                  className="cursor-pointer rounded-lg border border-[#d8e2f5] px-2.5 py-1 text-xs font-medium"
                                >
                                  Set Active
                                </button>
                              ) : null}
                              <button
                                type="button"
                                onClick={() => void removeReadingTest(test.id)}
                                disabled={busyReadingDeleteId === test.id}
                                className="cursor-pointer rounded-lg border border-[#f0c9c9] px-2.5 py-1 text-xs text-[#a33b3b] disabled:cursor-not-allowed disabled:opacity-60"
                                title="Delete this test permanently"
                              >
                                {busyReadingDeleteId === test.id ? "Removing..." : "Remove"}
                              </button>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </div>
                ) : null}
                  </div>
                )}

                {activeView === "settings" ? (
                  <div className="space-y-4">
                    <div className="rounded-2xl border border-[#dce5f5] bg-white p-5 shadow-sm">
                      <div className="mb-3">
                        <h2 className="text-lg font-semibold">Google tags &amp; Search Console</h2>
                        <p className="text-sm text-[#6e7b9a]">
                          GTM and the Google Ads tag load on every page. Search Console uses the HTML tag
                          verification meta on the home layout.
                        </p>
                      </div>
                      <div className="grid gap-3">
                        <label className="grid gap-1 text-sm">
                          <span>Google Tag Manager container ID</span>
                          <input
                            value={form.analytics.googleTagManagerId}
                            onChange={(event) =>
                              setForm((prev) => ({
                                ...prev,
                                analytics: {
                                  ...prev.analytics,
                                  googleTagManagerId: event.target.value,
                                },
                              }))
                            }
                            className="rounded-xl border border-[#d8e2f5] px-3 py-2 font-mono text-sm"
                            placeholder="GTM-WLRVJFWZ"
                            autoComplete="off"
                          />
                          <span className="text-xs text-[#7b8db5]">
                            Leave empty to disable Tag Manager. Format: GTM- followed by letters and numbers.
                          </span>
                        </label>
                        <label className="grid gap-1 text-sm">
                          <span>Google Ads tag ID (gtag)</span>
                          <input
                            value={form.analytics.googleAdsTagId}
                            onChange={(event) =>
                              setForm((prev) => ({
                                ...prev,
                                analytics: {
                                  ...prev.analytics,
                                  googleAdsTagId: event.target.value,
                                },
                              }))
                            }
                            className="rounded-xl border border-[#d8e2f5] px-3 py-2 font-mono text-sm"
                            placeholder="AW-11303199437"
                            autoComplete="off"
                          />
                          <span className="text-xs text-[#7b8db5]">
                            From Google Ads → set up tag. Format: AW- followed by digits. Leave empty to disable.
                          </span>
                        </label>
                        <label className="grid gap-1 text-sm">
                          <span>Google Ads lead conversion label</span>
                          <input
                            value={form.analytics.googleAdsLeadConversionLabel}
                            onChange={(event) =>
                              setForm((prev) => ({
                                ...prev,
                                analytics: {
                                  ...prev.analytics,
                                  googleAdsLeadConversionLabel: event.target.value,
                                },
                              }))
                            }
                            className="rounded-xl border border-[#d8e2f5] px-3 py-2 font-mono text-sm"
                            placeholder="bMn6CNLT6qgZEM3F5I0q"
                            autoComplete="off"
                          />
                          <span className="text-xs text-[#7b8db5]">
                            From the conversion event snippet (suffix after AW- id). Fires on IELTS Reading
                            admission form success.
                          </span>
                        </label>
                        <label className="grid gap-1 text-sm">
                          <span>Google Search Console verification (meta content)</span>
                          <input
                            value={form.analytics.googleSiteVerification}
                            onChange={(event) =>
                              setForm((prev) => ({
                                ...prev,
                                analytics: {
                                  ...prev.analytics,
                                  googleSiteVerification: event.target.value,
                                },
                              }))
                            }
                            className="rounded-xl border border-[#d8e2f5] px-3 py-2 font-mono text-sm"
                            placeholder="Paste the content value from the HTML tag"
                            autoComplete="off"
                          />
                          <span className="text-xs text-[#7b8db5]">
                            Leave empty to remove the verification meta tag.
                          </span>
                        </label>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-[#dce5f5] bg-white p-5 shadow-sm">
                      <div className="mb-3">
                        <h2 className="text-lg font-semibold">Admission page — manual payment numbers</h2>
                        <p className="text-sm text-[#6e7b9a]">
                          These appear on the public{" "}
                          <Link href="/admission" className="font-medium text-[#1f2d57] underline">
                            /admission
                          </Link>{" "}
                          form. Saved with site content in the database.
                        </p>
                      </div>
                      <div className="grid gap-4">
                        {ADMISSION_PAYMENT_METHODS.map((method) => (
                          <div
                            key={method}
                            className="grid gap-2 rounded-xl border border-[#e8edf7] p-3 md:grid-cols-2"
                          >
                            <label className="grid gap-1 text-sm">
                              <span className="font-medium capitalize">{method} — label</span>
                              <input
                                value={form.admissionPaymentGuide[method].title}
                                onChange={(event) =>
                                  setForm((prev) => ({
                                    ...prev,
                                    admissionPaymentGuide: {
                                      ...prev.admissionPaymentGuide,
                                      [method]: {
                                        ...prev.admissionPaymentGuide[method],
                                        title: event.target.value,
                                      },
                                    },
                                  }))
                                }
                                className="rounded-xl border border-[#d8e2f5] px-3 py-2"
                              />
                            </label>
                            <label className="grid gap-1 text-sm">
                              <span className="font-medium capitalize">{method} — account number</span>
                              <input
                                value={form.admissionPaymentGuide[method].account}
                                onChange={(event) =>
                                  setForm((prev) => ({
                                    ...prev,
                                    admissionPaymentGuide: {
                                      ...prev.admissionPaymentGuide,
                                      [method]: {
                                        ...prev.admissionPaymentGuide[method],
                                        account: event.target.value,
                                      },
                                    },
                                  }))
                                }
                                className="rounded-xl border border-[#d8e2f5] px-3 py-2 font-mono text-sm"
                              />
                            </label>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="rounded-2xl border border-[#dce5f5] bg-white p-5 shadow-sm">
                      <div className="mb-3">
                        <h2 className="text-lg font-semibold">SMTP Settings</h2>
                        <p className="text-sm text-[#6e7b9a]">
                          Configure your mail server for student notifications and newsletter features.
                        </p>
                      </div>
                      <div className="grid gap-3 md:grid-cols-2">
                        <label className="grid gap-1 text-sm">
                          <span>Host</span>
                          <input
                            value={form.smtp.host}
                            onChange={(event) =>
                              setForm((prev) => ({
                                ...prev,
                                smtp: { ...prev.smtp, host: event.target.value },
                              }))
                            }
                            className="rounded-xl border border-[#d8e2f5] px-3 py-2"
                            placeholder="smtp.gmail.com"
                          />
                        </label>
                        <label className="grid gap-1 text-sm">
                          <span>Port</span>
                          <input
                            value={form.smtp.port}
                            onChange={(event) =>
                              setForm((prev) => ({
                                ...prev,
                                smtp: { ...prev.smtp, port: event.target.value },
                              }))
                            }
                            className="rounded-xl border border-[#d8e2f5] px-3 py-2"
                            placeholder="587"
                          />
                        </label>
                        <label className="grid gap-1 text-sm">
                          <span>Username</span>
                          <input
                            value={form.smtp.user}
                            onChange={(event) =>
                              setForm((prev) => ({
                                ...prev,
                                smtp: { ...prev.smtp, user: event.target.value },
                              }))
                            }
                            className="rounded-xl border border-[#d8e2f5] px-3 py-2"
                            placeholder="your@email.com"
                          />
                        </label>
                        <label className="grid gap-1 text-sm">
                          <span>Password / App Password</span>
                          <input
                            type="password"
                            value={form.smtp.pass}
                            onChange={(event) =>
                              setForm((prev) => ({
                                ...prev,
                                smtp: { ...prev.smtp, pass: event.target.value },
                              }))
                            }
                            className="rounded-xl border border-[#d8e2f5] px-3 py-2"
                            placeholder="••••••••"
                          />
                        </label>
                        <label className="grid gap-1 text-sm md:col-span-2">
                          <span>From Email</span>
                          <input
                            value={form.smtp.from}
                            onChange={(event) =>
                              setForm((prev) => ({
                                ...prev,
                                smtp: { ...prev.smtp, from: event.target.value },
                              }))
                            }
                            className="rounded-xl border border-[#d8e2f5] px-3 py-2"
                            placeholder="no-reply@dhakaenglishlab.com"
                          />
                        </label>
                        <label className="flex items-center gap-2 text-sm md:col-span-2">
                          <input
                            type="checkbox"
                            checked={form.smtp.enabled}
                            onChange={(event) =>
                              setForm((prev) => ({
                                ...prev,
                                smtp: { ...prev.smtp, enabled: event.target.checked },
                              }))
                            }
                          />
                          Enable SMTP
                        </label>
                      </div>
                      <div className="mt-4 flex flex-wrap items-center gap-2">
                        <input
                          type="email"
                          value={smtpTestEmail}
                          onChange={(event) => setSmtpTestEmail(event.target.value)}
                          className="min-w-[220px] flex-1 rounded-xl border border-[#d8e2f5] px-3 py-2 text-sm"
                          placeholder="recipient@email.com"
                        />
                        <button
                          type="button"
                          onClick={() => void onSendSmtpTestEmail()}
                          disabled={isTestingSmtp}
                          className="cursor-pointer rounded-full border border-[#d8e2f5] bg-white px-4 py-2 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-70"
                        >
                          {isTestingSmtp ? "Sending..." : "Send Test Email"}
                        </button>
                      </div>
                      <p className="mt-2 text-sm text-[#6e7b9a]">{smtpTestStatus}</p>
                    </div>

                    <div className="rounded-2xl border border-[#dce5f5] bg-white p-5 shadow-sm">
                      <div className="mb-3">
                        <h2 className="text-lg font-semibold">Basic SEO Settings</h2>
                        <p className="text-sm text-[#6e7b9a]">
                          These values are used for browser title and search engine metadata.
                        </p>
                      </div>
                      <div className="grid gap-3">
                        <label className="grid gap-1 text-sm">
                          <span>Meta Title</span>
                          <input
                            value={form.seo.metaTitle}
                            onChange={(event) =>
                              setForm((prev) => ({
                                ...prev,
                                seo: { ...prev.seo, metaTitle: event.target.value },
                              }))
                            }
                            className="rounded-xl border border-[#d8e2f5] px-3 py-2"
                            placeholder="Dhaka English Lab | Learn English & IELTS"
                          />
                        </label>
                        <label className="grid gap-1 text-sm">
                          <span>Meta Description</span>
                          <textarea
                            value={form.seo.metaDescription}
                            onChange={(event) =>
                              setForm((prev) => ({
                                ...prev,
                                seo: { ...prev.seo, metaDescription: event.target.value },
                              }))
                            }
                            className="min-h-24 rounded-xl border border-[#d8e2f5] px-3 py-2"
                            placeholder="Simple lessons for speaking, writing, grammar, and IELTS success."
                          />
                        </label>
                        <label className="grid gap-1 text-sm">
                          <span>Keywords (comma separated)</span>
                          <input
                            value={form.seo.keywords}
                            onChange={(event) =>
                              setForm((prev) => ({
                                ...prev,
                                seo: { ...prev.seo, keywords: event.target.value },
                              }))
                            }
                            className="rounded-xl border border-[#d8e2f5] px-3 py-2"
                            placeholder="IELTS, English learning, Dhaka English Lab"
                          />
                        </label>
                      </div>

                      <div className="mt-6 border-t border-[#e8edf7] pt-5">
                        <h3 className="mb-1 text-base font-semibold text-[#1f2d57]">
                          Social previews (Open Graph & Twitter)
                        </h3>
                        <p className="mb-3 text-sm text-[#6e7b9a]">
                          Facebook, LinkedIn, and X use these when someone shares your site. Leave Open Graph
                          title or description empty to reuse the meta title and description above. Set{" "}
                          <span className="font-medium">NEXT_PUBLIC_SITE_URL</span> in production so image URLs
                          resolve correctly.
                        </p>
                        <div className="grid gap-3 md:grid-cols-2">
                          <label className="grid gap-1 text-sm md:col-span-2">
                            <span>Open Graph title (optional)</span>
                            <input
                              value={form.seo.ogTitle}
                              onChange={(event) =>
                                setForm((prev) => ({
                                  ...prev,
                                  seo: { ...prev.seo, ogTitle: event.target.value },
                                }))
                              }
                              className="rounded-xl border border-[#d8e2f5] px-3 py-2"
                              placeholder="Same as meta title if empty"
                            />
                          </label>
                          <label className="grid gap-1 text-sm md:col-span-2">
                            <span>Open Graph description (optional)</span>
                            <textarea
                              value={form.seo.ogDescription}
                              onChange={(event) =>
                                setForm((prev) => ({
                                  ...prev,
                                  seo: { ...prev.seo, ogDescription: event.target.value },
                                }))
                              }
                              className="min-h-20 rounded-xl border border-[#d8e2f5] px-3 py-2"
                              placeholder="Same as meta description if empty"
                            />
                          </label>
                          <label className="grid gap-1 text-sm md:col-span-2">
                            <span>Share image URL or path</span>
                            <input
                              value={form.seo.ogImageUrl}
                              onChange={(event) =>
                                setForm((prev) => ({
                                  ...prev,
                                  seo: { ...prev.seo, ogImageUrl: event.target.value },
                                }))
                              }
                              className="rounded-xl border border-[#d8e2f5] px-3 py-2"
                              placeholder="/logo.png or https://example.com/og.jpg"
                            />
                          </label>
                          <label className="grid gap-1 text-sm md:col-span-2">
                            <span>Twitter / X card type</span>
                            <select
                              value={form.seo.twitterCard}
                              onChange={(event) =>
                                setForm((prev) => ({
                                  ...prev,
                                  seo: {
                                    ...prev.seo,
                                    twitterCard: event.target.value as
                                      | "summary"
                                      | "summary_large_image",
                                  },
                                }))
                              }
                              className="rounded-xl border border-[#d8e2f5] px-3 py-2"
                            >
                              <option value="summary_large_image">Summary with large image</option>
                              <option value="summary">Summary</option>
                            </select>
                          </label>
                        </div>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-[#c8daf5] bg-[#f8fbff] p-5 shadow-sm">
                      <h3 className="text-base font-semibold text-[#1f2d57]">Database — safe full merge</h3>
                      <p className="mt-1 text-sm text-[#6e7b9a]">
                        Re-saves the current merged site document (your database values plus any new default
                        fields from app updates) to Supabase. Does not delete your custom text; use after a
                        deploy if you want new fields written to the database without editing the form.
                      </p>
                      <button
                        type="button"
                        onClick={() => void onPersistMergedSiteContent()}
                        className="mt-3 cursor-pointer rounded-full border border-[#d8e2f5] bg-white px-4 py-2 text-sm font-medium text-[#1f2d57]"
                      >
                        Persist merged content to database
                      </button>
                      <p className="mt-2 text-sm text-[#6e7b9a]">{persistMergeStatus}</p>
                    </div>
                  </div>
                ) : null}


                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="submit"
                    className="cursor-pointer rounded-full bg-[#1f2d57] px-5 py-2.5 font-semibold text-white"
                  >
                    Save All Updates
                  </button>
                  <p className="text-sm text-[#6e7b9a]">{status}</p>
                </div>
                </form>
              )}


              {(activeView === "admissions" ||
                activeView === "student_registrations" ||
                activeView === "newsletter") && (
                <div className="space-y-4">
                  {activeView === "student_registrations" ? (
                    <div className="border-b border-[#e4e9f5] pb-4">
                      <h2 className="text-lg font-semibold text-[#1f2d57]">Student registrations</h2>
                      <p className="mt-1 text-sm text-[#6e7b9a]">Manage registered student accounts.</p>
                    </div>
                  ) : activeView === "admissions" ? (
                    <div className="border-b border-[#e4e9f5] pb-4">
                      <h2 className="text-lg font-semibold text-[#1f2d57]">Admission verification</h2>
                      <p className="mt-1 text-sm text-[#6e7b9a]">
                        Review payments, verify, confirm, or reject applications.
                      </p>
                    </div>
                  ) : activeView === "newsletter" ? (
                    <div className="border-b border-[#e4e9f5] pb-4">
                      <h2 className="text-lg font-semibold text-[#1f2d57]">Newsletter subscribers</h2>
                      <p className="mt-1 text-sm text-[#6e7b9a]">Review emails and export the subscriber list.</p>
                    </div>
                  ) : null}
                  <div className="grid min-h-0 grid-cols-1 items-stretch gap-6">
                  {activeView === "admissions" && (
                  <div className="flex h-full min-h-[320px] flex-col rounded-2xl border border-[#dce5f5] bg-white p-5 shadow-sm">
                    <div className="mb-4 flex shrink-0 flex-wrap items-center justify-between gap-3">
                      <h2 className="text-lg font-semibold">Admission Verification</h2>
                      <button
                        type="button"
                        onClick={() => {
                          void loadAdmissions();
                        }}
                        className="cursor-pointer rounded-full border border-[#d8e2f5] px-4 py-2 text-sm"
                      >
                        Refresh
                      </button>
                    </div>
                    <p className="mb-4 shrink-0 text-sm text-[#6e7b9a]">{admissionStatus}</p>
                    <div className="min-h-0 flex-1 space-y-3 overflow-y-auto pr-1">
                      {admissions.length === 0 ? (
                        <p className="rounded-xl border border-dashed border-[#d8e2f5] p-4 text-sm text-[#6e7b9a]">
                          No admission requests yet.
                        </p>
                      ) : (
                        admissions.map((item) => (
                          <article key={item.id} className="rounded-xl border border-[#d8e2f5] p-4">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <h3 className="font-semibold">
                                #{item.id} - {item.student_name}
                              </h3>
                              <span className="rounded-full bg-[#eef3ff] px-3 py-1 text-xs font-semibold">
                                {statusLabel(item.status)}
                              </span>
                            </div>
                            <p className="mt-2 text-sm text-[#334164]">
                              Course: {item.course_name}
                              {item.live_course_id ? ` · Live #${item.live_course_id}` : ""} | Amount: BDT{" "}
                              {Number(item.paid_amount)} | Method: {item.payment_method}
                            </p>
                            <p className="text-sm text-[#334164]">
                              Sender: {item.sender_number} | TrxID: {item.transaction_id}
                            </p>
                            <p className="text-sm text-[#6e7b9a]">
                              Contact: {item.phone} / {item.email}
                            </p>
                            {item.note ? <p className="text-sm text-[#6e7b9a]">Note: {item.note}</p> : null}
                            <div className="mt-3 flex flex-wrap gap-2">
                              <button
                                type="button"
                                disabled={busyAdmissionId === item.id || item.status !== "payment_submitted"}
                                onClick={() => void onAdmissionAction(item.id, "payment_verified")}
                                className="cursor-pointer rounded-full border border-[#d8e2f5] px-3 py-1.5 text-sm"
                              >
                                Verify Payment
                              </button>
                              <button
                                type="button"
                                disabled={busyAdmissionId === item.id || item.status !== "payment_verified"}
                                onClick={() => void onAdmissionAction(item.id, "admission_confirmed")}
                                className="cursor-pointer rounded-full bg-[#1f2d57] px-3 py-1.5 text-sm font-semibold text-white"
                              >
                                Confirm Admission
                              </button>
                              <button
                                type="button"
                                disabled={busyAdmissionId === item.id}
                                onClick={() => void onAdmissionAction(item.id, "rejected")}
                                className="cursor-pointer rounded-full border border-[#f1c3c3] bg-[#fff6f6] px-3 py-1.5 text-sm text-[#9b2f2f]"
                              >
                                Reject
                              </button>
                            </div>
                          </article>
                        ))
                      )}
                    </div>
                  </div>
                  )}

                  {activeView === "student_registrations" && (
                  <div className="flex h-full min-h-[320px] flex-col rounded-2xl border border-[#dce5f5] bg-white p-5 shadow-sm">
                    <div className="mb-4 flex shrink-0 flex-wrap items-center justify-between gap-3">
                      <h2 className="text-lg font-semibold">Student Registrations</h2>
                      <div className="flex items-center gap-2">
                        <span className="rounded-full bg-[#eef3ff] px-3 py-1 text-xs font-semibold text-[#1f2d57]">
                          {studentRegistrations.length} total
                        </span>
                        <a
                          href="/api/admin/students/export"
                          className="rounded-full border border-[#d8e2f5] bg-white px-3 py-1 text-xs font-semibold text-[#1f2d57]"
                        >
                          Export CSV
                        </a>
                      </div>
                    </div>
                    <p className="mb-4 shrink-0 text-sm text-[#6e7b9a]">{studentRegistrationStatus}</p>

                    <div className="min-h-0 flex-1 space-y-3 overflow-y-auto pr-1">
                      {studentRegistrations.length === 0 ? (
                        <p className="rounded-xl border border-dashed border-[#d8e2f5] p-4 text-sm text-[#6e7b9a]">
                          No student registrations yet.
                        </p>
                      ) : (
                        studentRegistrations.map((student) => (
                          <article
                            key={student.id}
                            className="rounded-xl border border-[#e4ecfb] px-3 py-2.5"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="font-medium">
                                #{student.id} - {student.full_name}
                              </p>
                              <span className="text-xs text-[#6e7b9a]">
                                Registered {new Date(student.created_at).toLocaleString()}
                              </span>
                            </div>
                            <p className="mt-1 text-sm text-[#334164]">{student.email}</p>
                            <p className="text-xs text-[#6e7b9a]">
                              Last login:{" "}
                              {student.last_login_at
                                ? new Date(student.last_login_at).toLocaleString()
                                : "Never"}
                            </p>
                            <div className="mt-2 flex justify-end">
                              <button
                                type="button"
                                onClick={() => void onDeleteStudentRegistration(student.id)}
                                disabled={busyStudentDeleteId === student.id}
                                className="cursor-pointer rounded-full border border-[#f1c3c3] bg-[#fff6f6] px-3 py-1.5 text-xs font-medium text-[#9b2f2f] disabled:cursor-not-allowed disabled:opacity-70"
                              >
                                {busyStudentDeleteId === student.id ? "Deleting..." : "Delete"}
                              </button>
                            </div>
                          </article>
                        ))
                      )}
                    </div>
                  </div>
                  )}

                  {activeView === "newsletter" && (
                  <div className="flex h-full min-h-[320px] flex-col rounded-2xl border border-[#dce5f5] bg-white p-5 shadow-sm">
                    <div className="mb-4 flex shrink-0 flex-wrap items-center justify-between gap-3">
                      <h2 className="text-lg font-semibold">Newsletter Subscribers</h2>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void loadNewsletterSubscriptions()}
                          className="cursor-pointer rounded-full border border-[#d8e2f5] px-4 py-2 text-sm"
                        >
                          Refresh
                        </button>
                        <span className="rounded-full bg-[#eef3ff] px-3 py-1 text-xs font-semibold text-[#1f2d57]">
                          {newsletterSubscriptions.length} total
                        </span>
                        <a
                          href="/api/admin/newsletter/export"
                          className="rounded-full border border-[#d8e2f5] bg-white px-3 py-1 text-xs font-semibold text-[#1f2d57]"
                        >
                          Export CSV
                        </a>
                      </div>
                    </div>
                    <p className="mb-4 shrink-0 text-sm text-[#6e7b9a]">{newsletterStatus}</p>

                    <div className="min-h-0 flex-1 space-y-3 overflow-y-auto pr-1">
                      {newsletterSubscriptions.length === 0 ? (
                        <p className="rounded-xl border border-dashed border-[#d8e2f5] p-4 text-sm text-[#6e7b9a]">
                          No newsletter subscribers yet.
                        </p>
                      ) : (
                        newsletterSubscriptions.map((item) => (
                          <article key={item.id} className="rounded-xl border border-[#e4ecfb] px-3 py-2.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="font-medium">#{item.id}</p>
                              <span className="text-xs text-[#6e7b9a]">
                                Subscribed {new Date(item.created_at).toLocaleString()}
                              </span>
                            </div>
                            <p className="mt-1 text-sm text-[#334164]">{item.email}</p>
                          </article>
                        ))
                      )}
                    </div>
                  </div>
                  )}
                  </div>
                </div>
              )}
            </section>
          </main>
        </div>
      </div>
    </div>
  );
}
