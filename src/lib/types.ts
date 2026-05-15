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

/** Manual payment numbers shown on /admission (bKash, Nagad, etc.). */
export type AdmissionPaymentGuide = Record<PaymentMethod, { title: string; account: string }>;

export type AdmissionSettings = {
  paymentGuide: AdmissionPaymentGuide;
};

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

/** GTM, Google Ads tag, and Search Console; editable from admin Settings. */
export type AnalyticsSettings = {
  /** e.g. GTM-WLRVJFWZ. Empty disables the GTM snippet. */
  googleTagManagerId: string;
  /** Google Ads gtag ID, e.g. AW-11303199437. Empty disables the Ads tag snippet. */
  googleAdsTagId: string;
  /** Conversion label for “Website lead” (suffix after AW- id), e.g. bMn6CNLT6qgZEM3F5I0q. */
  googleAdsLeadConversionLabel: string;
  /** `content` value from the Search Console meta tag. Empty disables verification. */
  googleSiteVerification: string;
};

export type ReadingPdfTest = {
  id: string;
  title: string;
  pdfUrl: string;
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
  analytics: AnalyticsSettings;
  admission: AdmissionSettings;
  reading: {
    pdfUrl: string;
    activeTestId?: string;
    tests?: ReadingPdfTest[];
  };
  footer: {
    brandName: string;
    about: string;
    quickLinks: LinkItem[];
    socialLinks: LinkItem[];
  };
};
