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
  footer: {
    brandName: string;
    about: string;
    quickLinks: LinkItem[];
    socialLinks: LinkItem[];
  };
};
