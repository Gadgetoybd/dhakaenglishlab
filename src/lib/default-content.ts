import type { SiteContent } from "@/lib/types";

export const DEFAULT_CONTENT: SiteContent = {
  branding: {
    siteName: "Dhaka English Lab",
    pageTitle: "Dhaka English Lab | Learn English & IELTS",
    metaDescription:
      "Get simple lessons for IELTS, spoken and written English. Improve grammar, vocabulary, speaking, and writing with practical daily guidance.",
    logoText: "Dhaka English Lab",
    whatsappNumber: "8801976606160",
  },
  hero: {
    eyebrow: "Practical English Learning Platform",
    title: "Learn English Easily & Score Higher in IELTS",
    subtitle:
      "Simple lessons for speaking, writing, grammar, and IELTS success. Build confidence with friendly, step-by-step guidance.",
    ctaPrimary: { label: "Start Learning", href: "#categories" },
    ctaSecondary: { label: "Free Tips", href: "#newsletter" },
    badges: [
      "Beginner to Intermediate",
      "Weekly IELTS Guidance",
      "Mobile Friendly Lessons",
    ],
    focusTitle: "Free IELTS Materials",
    focusItems: [
      "Reading Free Materials Download",
      "Writing Free Materials Download",
      "Speaking Free Materials Download",
      "Listening Free Materials Download",
    ],
    focusLink: {
      label: "Admission Information →",
      href: "https://chat.whatsapp.com/JmVEzb8ygkF0ZYUit3tWUS?mode=gi_t",
    },
  },
  skillTracks: ["Reading", "Listening", "Writing", "Speaking"],
  featuredLessons: [
    {
      image:
        "https://images.unsplash.com/photo-1513258496099-48168024aec0?auto=format&fit=crop&w=800&q=80",
      title: "IELTS Speaking Part 2: Answer Better",
      description:
        "Use a clear structure and natural vocabulary to improve your speaking band score.",
      link: "#",
    },
    {
      image:
        "https://images.unsplash.com/photo-1503676260728-1c00da094a0b?auto=format&fit=crop&w=800&q=80",
      title: "Simple Writing Framework for IELTS Task 2",
      description:
        "Learn a reliable intro-body-conclusion format that saves time and boosts clarity.",
      link: "#",
    },
    {
      image:
        "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=800&q=80",
      title: "Spoken English: Speak Naturally Every Day",
      description:
        "Practice common daily conversations and improve your fluency in 15 minutes.",
      link: "#",
    },
  ],
  whyChoose: [
    { title: "Easy Lessons", description: "Clear, short lessons without confusion." },
    {
      title: "Beginner Friendly",
      description: "Supportive content for all learning levels.",
    },
    {
      title: "Real IELTS Tips",
      description: "Actionable guidance from exam-focused practice.",
    },
    {
      title: "Practical Speaking Help",
      description: "Conversation-based exercises for daily confidence.",
    },
    {
      title: "Free Learning Resources",
      description: "Downloadable tools and weekly learning tips.",
    },
  ],
  testimonials: [
    {
      quote:
        "I improved from band 5.5 to 7 in IELTS writing because the lesson structure was so simple and practical.",
      name: "Rahim, IELTS Candidate",
    },
    {
      quote:
        "Daily speaking exercises made me more confident in interviews. I can now communicate clearly at work.",
      name: "Nusrat, Job Seeker",
    },
    {
      quote:
        "Grammar used to feel hard, but these lessons are easy to understand. I finally enjoy learning English.",
      name: "Fahim, University Student",
    },
  ],
  blogs: [
    {
      title: "10 Daily Habits to Improve Spoken English",
      excerpt:
        "Build fluency with simple routines you can follow every day, even with a busy schedule.",
      link: "#",
    },
    {
      title: "How to Avoid Common IELTS Writing Mistakes",
      excerpt:
        "Learn practical corrections for grammar, structure, and vocabulary that affect your score.",
      link: "#",
    },
    {
      title: "Easy Grammar Rules Every Beginner Must Know",
      excerpt:
        "Understand key grammar topics with clear examples for speaking and writing accuracy.",
      link: "#",
    },
  ],
  faq: [
    {
      question: "Do I need a high level of English to start?",
      answer:
        "No. Our lessons are beginner friendly and designed to grow your confidence step by step.",
    },
    {
      question: "How often should I practice each week?",
      answer:
        "We recommend 20-30 minutes daily for consistent progress in speaking and writing.",
    },
    {
      question: "Are IELTS lessons included for all learners?",
      answer:
        "Yes. We provide practical IELTS tips with examples for listening, reading, writing, and speaking.",
    },
    {
      question: "Can I improve my IELTS band score in two or three months?",
      answer:
        "Many learners improve with steady practice and feedback. Your pace depends on your starting level, goals, and how consistently you study—we help you build a realistic plan.",
    },
    {
      question: "Do you help with spoken English for jobs and interviews?",
      answer:
        "Yes. We focus on clear pronunciation, common interview questions, and professional phrases so you can speak with confidence at work.",
    },
  ],
  newsletter: {
    title: "Get Weekly English Tips by Email",
    description: "Join our community and receive practical mini lessons every week.",
    buttonLabel: "Subscribe",
  },
  contact: {
    title: "Have Questions? Let's Talk",
    description: "We are happy to guide your English learning journey.",
    email: "dhakaenglishlab2025@gmail.com",
    phone: "01976-606160",
    location: "Dhaka, Bangladesh",
  },
  smtp: {
    host: "",
    port: "587",
    user: "",
    pass: "",
    from: "",
    enabled: false,
  },
  seo: {
    metaTitle: "Dhaka English Lab | Learn English & IELTS",
    metaDescription:
      "Simple lessons for speaking, writing, grammar, and IELTS success.",
    keywords: "IELTS, English learning, spoken English, Dhaka English Lab",
    ogTitle: "",
    ogDescription: "",
    ogImageUrl: "/logo.png",
    twitterCard: "summary_large_image",
  },
  analytics: {
    googleTagManagerId: "GTM-WLRVJFWZ",
    googleAdsTagId: "AW-11303199437",
    googleAdsLeadConversionLabel: "bMn6CNLT6qgZEM3F5I0q",
    googleSiteVerification: "g8d4HjY7181CGayVfPVZWyjvZiqsg6RgKosTwROpOjw",
  },
  admission: {
    paymentGuide: {
      bkash: { title: "bKash Personal", account: "01727 028296" },
      nagad: { title: "Nagad Personal", account: "01822-222222" },
      upay: { title: "Upay Personal", account: "01933-333333" },
      rocket: { title: "Rocket Personal", account: "01644-444444" },
    },
  },
  reading: {
    pdfUrl: "/reading-tests/cambridge-ielts-18-academic-reading-test-1.pdf",
    activeTestId: "test-1",
    tests: [
      {
        id: "test-1",
        title: "Test 1 - Cambridge IELTS 18",
        pdfUrl: "/reading-tests/cambridge-ielts-18-academic-reading-test-1.pdf",
      },
    ],
  },
  footer: {
    brandName: "Dhaka English Lab",
    about:
      "Friendly English learning for students, job seekers, and IELTS candidates.",
    quickLinks: [
      { label: "About", href: "#why-us" },
      { label: "Contact", href: "#contact" },
      { label: "Privacy Policy", href: "#" },
      { label: "Terms", href: "#" },
    ],
    socialLinks: [
      { label: "Facebook", href: "https://www.facebook.com/dhakaenglishlab" },
      { label: "YouTube", href: "https://www.youtube.com/@Dhaka_English_Lab" },
      { label: "Instagram", href: "#" },
      { label: "LinkedIn", href: "#" },
    ],
  },
};
