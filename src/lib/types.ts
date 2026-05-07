export type LinkItem = {
  label: string;
  href: string;
};

export type HeroContent = {
  eyebrow: string;
  title: string;
  subtitle: string;
  ctaPrimary: LinkItem;
  ctaSecondary: LinkItem;
  badges: string[];
  focusTitle: string;
  focusItems: string[];
  focusLink: LinkItem;
};

export type LessonItem = {
  image: string;
  title: string;
  description: string;
  link: string;
};

export type WhyItem = {
  title: string;
  description: string;
};

export type TestimonialItem = {
  quote: string;
  name: string;
};

export type BlogItem = {
  title: string;
  excerpt: string;
  link: string;
};

export type FaqItem = {
  question: string;
  answer: string;
};

export type PaymentMethod = "bkash" | "nagad" | "upay" | "rocket";

export type AdmissionStatus =
  | "payment_submitted"
  | "payment_verified"
  | "admission_confirmed"
  | "rejected";

export type AdmissionApplication = {
  id: number;
  created_at: string;
  updated_at: string;
  student_name: string;
  email: string;
  phone: string;
  course_name: string;
  payment_method: PaymentMethod;
  sender_number: string;
  transaction_id: string;
  paid_amount: number;
  note: string;
  status: AdmissionStatus;
  verified_by: string | null;
  verification_note: string | null;
  live_course_id: number | null;
};

export type LiveCourse = {
  id: number;
  created_at: string;
  updated_at: string;
  title: string;
  description: string;
  schedule_summary: string;
  price_bdt: number;
  meeting_link: string;
  sort_order: number;
  is_published: boolean;
  accepting_admissions: boolean;
};

export type StudentUser = {
  id: number;
  created_at: string;
  updated_at: string;
  full_name: string;
  email: string;
  password_hash: string;
  last_login_at: string | null;
};

export type StudentPublicProfile = {
  id: number;
  full_name: string;
  email: string;
  last_login_at: string | null;
  created_at: string;
};

export type StudentRegistrationRecord = {
  id: number;
  full_name: string;
  email: string;
  created_at: string;
  last_login_at: string | null;
};

export type NewsletterSubscriptionRecord = {
  id: number;
  email: string;
  created_at: string;
};

export type CourseLeadStatus =
  | "new"
  | "contacted"
  | "payment_submitted"
  | "payment_verified"
  | "converted"
  | "closed";

/**
 * A "Course Lead / Inquiry" submitted from a marketing landing page (e.g. the
 * IELTS Reading landing). Captures both top-of-funnel inquiries AND optional
 * payment details (bKash/Nagad/Upay/Rocket) that admins can verify.
 */
export type CourseLead = {
  id: number;
  created_at: string;
  updated_at: string;
  /** Identifier of the landing page that captured the lead, e.g. `ielts_reading`. */
  source: string;
  full_name: string;
  phone: string;
  email: string | null;
  /** Current self-reported English level, e.g. "Beginner", "Band 5". */
  current_level: string | null;
  /** Target IELTS band the student wants to reach. */
  target_band: string | null;
  /** Reason for taking IELTS, e.g. "Higher Study", "Job / Immigration". */
  reason: string | null;
  /** Free-form message from the student. */
  message: string | null;
  status: CourseLeadStatus;
  /** Internal note added by an admin during follow-up. */
  admin_note: string | null;
  /** Optional: mobile financial service used to pay course fee. */
  payment_method: PaymentMethod | null;
  /** Sender's bKash/Nagad/Upay/Rocket number used to send the payment. */
  sender_number: string | null;
  /** Transaction ID (TrxID) returned by the MFS. */
  transaction_id: string | null;
  /** Paid amount in BDT. */
  paid_amount: number | null;
  /** Admin who verified the payment, if any. */
  verified_by: string | null;
  /** Optional verification note left by the admin. */
  verification_note: string | null;
};

export type SmtpSettings = {
  host: string;
  port: string;
  user: string;
  pass: string;
  from: string;
  enabled: boolean;
};

export type TwitterCardType = "summary" | "summary_large_image";

export type SeoSettings = {
  metaTitle: string;
  metaDescription: string;
  keywords: string;
  /** Facebook / LinkedIn preview; empty uses meta title */
  ogTitle: string;
  /** Open Graph description; empty uses meta description */
  ogDescription: string;
  /** Absolute URL or site-relative path e.g. /logo.png */
  ogImageUrl: string;
  twitterCard: TwitterCardType;
};

export type ReadingPdfTest = {
  id: string;
  title: string;
  pdfUrl: string;
};

export type MockTestSectionType = "reading" | "listening" | "writing" | "speaking";

/**
 * Question types supported across IELTS-style sections.
 * Legacy values `mcq` (single-answer multiple choice) and `short_text` are kept
 * for backward-compatibility with previously created mock tests.
 */
export type MockTestQuestionType =
  | "mcq"
  | "short_text"
  | "mcq_single"
  | "mcq_multi"
  | "true_false_not_given"
  | "yes_no_not_given"
  | "gap_fill"
  | "paragraph_matching"
  | "matching_people"
  | "matching_headings";

export type MockTestQuestion = {
  id: string;
  /** Display number (e.g. 1, 14, 27) shown on the answer sheet. Optional for legacy tests. */
  number?: number;
  /** Prompt text. For gap_fill questions belonging to a templated group, this can be the line/sentence containing the blank. */
  prompt: string;
  type: MockTestQuestionType;
  /** For MCQ-style questions: the available answer options. */
  options?: string[];
  /**
   * Expected correct answer for auto-scoring.
   * - `mcq` / `mcq_single` / `true_false_not_given` / `yes_no_not_given` / `paragraph_matching` / `matching_people` / `matching_headings`: single value.
   * - `mcq_multi`: stored as a comma-separated list of selected option values.
   * - `gap_fill` / `short_text`: free text. Use `acceptedAnswers` for multiple acceptable spellings.
   */
  correctAnswer?: string;
  /** Optional list of additional acceptable answers for free-text questions. */
  acceptedAnswers?: string[];
  marks: number;
};

/**
 * A "stage" inside a question group: lets admins split a long question group
 * into smaller phases (Stage 1, Stage 2, …) that share the same instructions /
 * question type but logically belong to different sub-tasks.
 */
export type MockTestQuestionStage = {
  id: string;
  /** Optional title displayed for this stage (e.g. "Stage 1", "Notes — page 1"). */
  title?: string;
  /** Optional short label (e.g. "Stage 1") used as a divider in the student UI. */
  label?: string;
  questions: MockTestQuestion[];
};

/**
 * A logical block of questions sharing a common instruction & question type.
 * Mirrors the Cambridge / engnovate IELTS layout, e.g. "Questions 1-7: Complete the notes below..."
 */
export type MockTestQuestionGroup = {
  id: string;
  type: MockTestQuestionType;
  /** Human-readable title shown above the group, e.g. "Questions 1-7". */
  title?: string;
  /** Full instruction block, e.g. "Complete the notes below. Choose ONE WORD ONLY..." */
  instructions?: string;
  /** Optional heading shown directly above the items (e.g. summary heading, list-of-people header). */
  itemsHeading?: string;
  /**
   * Shared option pool for this group:
   * - `paragraph_matching`: paragraph letters (A, B, C, ...).
   * - `matching_people` / `matching_headings`: list of people / headings rendered as a labelled list.
   * - `mcq_single` / `mcq_multi`: per-question options usually live on the question; this is a fallback shared list.
   */
  sharedOptions?: string[];
  /** Range of question numbers in this group (inclusive). */
  numberRange?: { from: number; to: number };
  /**
   * Optional break-down of questions into ordered stages. When present, this is
   * the canonical source of questions for the group; the flat `questions[]`
   * field is kept only for backward-compatibility with older tests.
   */
  stages?: MockTestQuestionStage[];
  questions: MockTestQuestion[];
};

export type MockTestSection = {
  id: string;
  type: MockTestSectionType;
  title: string;
  durationMinutes: number;
  instructions?: string;
  passage?: string;
  /** Optional pre-passage label (e.g. "Part 1", "Reading Passage 1"). */
  partLabel?: string;
  /** Optional title above the passage (e.g. "Georgia O'Keeffe"). */
  passageTitle?: string;
  /** Optional subtitle / italic preamble shown under the passage title. */
  passageSubtitle?: string;
  mediaUrl?: string;
  /**
   * New IELTS-style organisation: questions broken into instruction-bearing groups.
   * Either `questionGroups` (preferred) or `questions` (legacy flat list) should be present.
   */
  questionGroups?: MockTestQuestionGroup[];
  questions: MockTestQuestion[];
};

export type MockBandMappingItem = {
  minRawScore: number;
  band: number;
};

export type MockTestDefinition = {
  id: string;
  slug: string;
  title: string;
  description: string;
  totalDurationMinutes: number;
  isPublished: boolean;
  sections: MockTestSection[];
  readingBandMap?: MockBandMappingItem[];
  listeningBandMap?: MockBandMappingItem[];
  createdAt: string;
  updatedAt: string;
};

export type MockAttemptAnswer = {
  questionId: string;
  value: string;
};

export type MockAttemptSectionResult = {
  sectionId: string;
  sectionType: MockTestSectionType;
  earnedMarks: number;
  totalMarks: number;
  correctCount: number;
  totalQuestions: number;
  band?: number;
  reviewStatus?: "pending_review" | "reviewed";
  reviewedScore?: number;
  reviewedBand?: number;
  reviewNote?: string;
  reviewedBy?: string;
};

export type MockTestAttempt = {
  id: string;
  testId: string;
  studentId: number;
  startedAt: string;
  submittedAt?: string;
  expiresAt: string;
  status: "in_progress" | "submitted" | "auto_submitted";
  answers: MockAttemptAnswer[];
  sectionResults?: MockAttemptSectionResult[];
  totalEarnedMarks?: number;
  totalMarks?: number;
  createdAt: string;
  updatedAt: string;
};

export type SiteContent = {
  branding: {
    siteName: string;
    pageTitle: string;
    metaDescription: string;
    logoText: string;
    whatsappNumber: string;
  };
  hero: HeroContent;
  skillTracks: string[];
  featuredLessons: LessonItem[];
  whyChoose: WhyItem[];
  testimonials: TestimonialItem[];
  blogs: BlogItem[];
  faq: FaqItem[];
  newsletter: {
    title: string;
    description: string;
    buttonLabel: string;
  };
  contact: {
    title: string;
    description: string;
    email: string;
    phone: string;
    location: string;
  };
  smtp: SmtpSettings;
  seo: SeoSettings;
  reading: {
    pdfUrl: string;
    activeTestId?: string;
    tests?: ReadingPdfTest[];
  };
  mockTests?: MockTestDefinition[];
  footer: {
    brandName: string;
    about: string;
    quickLinks: LinkItem[];
    socialLinks: LinkItem[];
  };
};
