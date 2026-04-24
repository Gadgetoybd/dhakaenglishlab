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

export type SmtpSettings = {
  host: string;
  port: string;
  user: string;
  pass: string;
  from: string;
  enabled: boolean;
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
