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
    focusTitle: "Today's Focus",
    focusItems: [
      "Band 7 speaking strategies",
      "Daily grammar essentials",
      "Task 2 writing structure",
      "Useful vocabulary in context",
    ],
    focusLink: { label: "View featured lessons →", href: "#lessons" },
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
    email: "hello@dhakaenglishlab.com",
    phone: "+880 1000-000000",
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
  mockTests: [
    {
      id: "mock-reading-only-1",
      slug: "ielts-reading-mock-1",
      title: "IELTS Reading Mock 1 (Reading only)",
      description:
        "৬০ মিনিটের টাইমার — একটি প্যাসেজ ও আইএলটিএস-স্টাইল প্রশ্ন। শুধু রিডিং অনুশীলনের জন্য।",
      totalDurationMinutes: 60,
      isPublished: true,
      sections: [
        {
          id: "reading-only-main",
          type: "reading",
          title: "Reading",
          durationMinutes: 60,
          instructions:
            "Read the passage carefully. Answer every question. For short answers, use the exact word or phrase from the passage where possible.",
          passage: `Many cities are redesigning their transport systems to reduce congestion and air pollution. Rather than encouraging more private cars, planners are prioritizing buses, cycling lanes, and reliable rail links. A frequent complaint from commuters is inconsistent scheduling; when services run on time, public satisfaction rises sharply.

Electric buses are increasingly common because they produce less noise and lower emissions at the point of use. However, their adoption depends on charging infrastructure and upfront cost. Some municipalities partner with energy providers to spread these costs over several years.

Critics argue that infrastructure projects disrupt daily life during construction. Supporters respond that short-term inconvenience can lead to long-term gains in health, travel time, and economic productivity. Successful schemes usually combine engineering upgrades with public communication so residents understand the benefits and timelines.`,
          questions: [
            {
              id: "ro1-q1",
              prompt: "What is the passage mainly about?",
              type: "mcq",
              options: [
                "Building more parking for private cars",
                "Urban transport changes to cut congestion and pollution",
                "Tourism marketing in capital cities",
                "International trade in electric vehicles",
              ],
              correctAnswer: "Urban transport changes to cut congestion and pollution",
              marks: 1,
            },
            {
              id: "ro1-q2",
              prompt: "According to the passage, what makes public satisfaction rise sharply?",
              type: "mcq",
              options: [
                "Lower ticket prices only",
                "Services running on time",
                "More advertising on buses",
                "Fewer cycling lanes",
              ],
              correctAnswer: "Services running on time",
              marks: 1,
            },
            {
              id: "ro1-q3",
              prompt: "Electric buses depend on charging infrastructure and what other factor?",
              type: "mcq",
              options: [
                "upfront cost",
                "driver uniforms",
                "tourist seasons",
                "paper tickets",
              ],
              correctAnswer: "upfront cost",
              marks: 1,
            },
            {
              id: "ro1-q4",
              prompt: "Write one word: Critics say infrastructure projects cause disruption during which phase?",
              type: "short_text",
              correctAnswer: "construction",
              marks: 1,
            },
            {
              id: "ro1-q5",
              prompt: "Successful schemes combine engineering upgrades with what?",
              type: "mcq",
              options: [
                "public communication",
                "higher fuel taxes only",
                "closing all rail lines",
                "banning bicycles",
              ],
              correctAnswer: "public communication",
              marks: 1,
            },
          ],
        },
      ],
      readingBandMap: [
        { minRawScore: 0, band: 4 },
        { minRawScore: 1, band: 5 },
        { minRawScore: 2, band: 5.5 },
        { minRawScore: 3, band: 6 },
        { minRawScore: 4, band: 6.5 },
        { minRawScore: 5, band: 7 },
      ],
      createdAt: new Date(0).toISOString(),
      updatedAt: new Date(0).toISOString(),
    },
    {
      id: "mock-full-ielts-1",
      slug: "full-ielts-mock-1",
      title: "Full IELTS Mock Test 1",
      description: "Timed full IELTS mock covering Reading, Listening, Writing, and Speaking.",
      totalDurationMinutes: 165,
      isPublished: true,
      sections: [
        {
          id: "reading-1",
          type: "reading",
          title: "Reading",
          durationMinutes: 60,
          instructions: "Read the passage and answer all questions.",
          passage:
            "Urban agriculture has grown rapidly in many cities as residents seek sustainable food options.",
          questions: [
            {
              id: "r1-q1",
              prompt: "Urban agriculture mainly helps cities by improving what?",
              type: "mcq",
              options: ["Traffic flow", "Local food access", "Weather control", "Tax policy"],
              correctAnswer: "Local food access",
              marks: 1,
            },
            {
              id: "r1-q2",
              prompt: "Write one key benefit mentioned in the passage.",
              type: "short_text",
              correctAnswer: "sustainable food options",
              marks: 1,
            },
          ],
        },
        {
          id: "listening-1",
          type: "listening",
          title: "Listening",
          durationMinutes: 30,
          instructions: "Listen to the audio and answer all questions.",
          mediaUrl: "",
          questions: [
            {
              id: "l1-q1",
              prompt: "What time does the class begin?",
              type: "mcq",
              options: ["6:00 PM", "6:30 PM", "7:00 PM", "7:30 PM"],
              correctAnswer: "7:00 PM",
              marks: 1,
            },
          ],
        },
        {
          id: "writing-1",
          type: "writing",
          title: "Writing",
          durationMinutes: 60,
          instructions: "Write at least 250 words on the topic.",
          questions: [
            {
              id: "w1-q1",
              prompt: "Some people think remote work improves quality of life. Discuss both views and give your opinion.",
              type: "short_text",
              marks: 0,
            },
          ],
        },
        {
          id: "speaking-1",
          type: "speaking",
          title: "Speaking",
          durationMinutes: 15,
          instructions: "Record your answer or prepare spoken responses.",
          questions: [
            {
              id: "s1-q1",
              prompt: "Describe a person who influenced your learning journey.",
              type: "short_text",
              marks: 0,
            },
          ],
        },
      ],
      readingBandMap: [
        { minRawScore: 0, band: 4 },
        { minRawScore: 1, band: 5 },
        { minRawScore: 2, band: 6 },
      ],
      listeningBandMap: [
        { minRawScore: 0, band: 4 },
        { minRawScore: 1, band: 5 },
      ],
      createdAt: new Date(0).toISOString(),
      updatedAt: new Date(0).toISOString(),
    },
    {
      id: "mock-full-ielts-2",
      slug: "full-ielts-mock-2",
      title: "Full IELTS Mock Test 2",
      description: "Balanced mock test set for intermediate learners with practical IELTS-style tasks.",
      totalDurationMinutes: 170,
      isPublished: true,
      sections: [
        {
          id: "reading-2",
          type: "reading",
          title: "Reading",
          durationMinutes: 60,
          instructions: "Read the passage and answer the questions carefully.",
          passage:
            "Public libraries are changing from book-only spaces to community learning hubs with digital services.",
          questions: [
            {
              id: "r2-q1",
              prompt: "Modern libraries are increasingly used as what?",
              type: "mcq",
              options: ["Storage rooms", "Community learning hubs", "Sports centers", "Parking offices"],
              correctAnswer: "Community learning hubs",
              marks: 1,
            },
            {
              id: "r2-q2",
              prompt: "What additional service is highlighted in the passage?",
              type: "short_text",
              correctAnswer: "digital services",
              marks: 1,
            },
          ],
        },
        {
          id: "listening-2",
          type: "listening",
          title: "Listening",
          durationMinutes: 30,
          instructions: "Listen and choose the best answer.",
          mediaUrl: "",
          questions: [
            {
              id: "l2-q1",
              prompt: "When is the orientation session?",
              type: "mcq",
              options: ["Monday morning", "Tuesday afternoon", "Wednesday evening", "Friday morning"],
              correctAnswer: "Tuesday afternoon",
              marks: 1,
            },
            {
              id: "l2-q2",
              prompt: "Write the room number mentioned by the speaker.",
              type: "short_text",
              correctAnswer: "204",
              marks: 1,
            },
          ],
        },
        {
          id: "writing-2",
          type: "writing",
          title: "Writing",
          durationMinutes: 60,
          instructions: "Write at least 250 words with clear arguments.",
          questions: [
            {
              id: "w2-q1",
              prompt: "Some people believe university education should be free. Discuss both views and give your opinion.",
              type: "short_text",
              marks: 0,
            },
          ],
        },
        {
          id: "speaking-2",
          type: "speaking",
          title: "Speaking",
          durationMinutes: 20,
          instructions: "Prepare and answer speaking prompts naturally.",
          questions: [
            {
              id: "s2-q1",
              prompt: "Describe a skill you learned recently and explain why it is useful.",
              type: "short_text",
              marks: 0,
            },
          ],
        },
      ],
      readingBandMap: [
        { minRawScore: 0, band: 4 },
        { minRawScore: 1, band: 5 },
        { minRawScore: 2, band: 6 },
      ],
      listeningBandMap: [
        { minRawScore: 0, band: 4 },
        { minRawScore: 1, band: 5 },
        { minRawScore: 2, band: 6 },
      ],
      createdAt: new Date(0).toISOString(),
      updatedAt: new Date(0).toISOString(),
    },
    {
      id: "mock-reading-listening-fast",
      slug: "reading-listening-quick-mock",
      title: "Reading + Listening Quick Mock",
      description: "Shorter timed demo mock for quick practice and familiarization.",
      totalDurationMinutes: 90,
      isPublished: true,
      sections: [
        {
          id: "reading-quick-1",
          type: "reading",
          title: "Reading",
          durationMinutes: 45,
          instructions: "Read quickly and identify key ideas.",
          passage:
            "Online education provides flexibility but requires strong self-discipline from learners.",
          questions: [
            {
              id: "rq1-q1",
              prompt: "One advantage of online education mentioned is:",
              type: "mcq",
              options: ["Strict schedules", "Flexibility", "No assignments", "No internet needed"],
              correctAnswer: "Flexibility",
              marks: 1,
            },
            {
              id: "rq1-q2",
              prompt: "What personal quality is required according to the passage?",
              type: "short_text",
              correctAnswer: "self-discipline",
              marks: 1,
            },
          ],
        },
        {
          id: "listening-quick-1",
          type: "listening",
          title: "Listening",
          durationMinutes: 30,
          instructions: "Listen once and answer directly.",
          mediaUrl: "",
          questions: [
            {
              id: "lq1-q1",
              prompt: "Which transport option does the speaker recommend?",
              type: "mcq",
              options: ["Bus", "Taxi", "Metro", "Bicycle"],
              correctAnswer: "Metro",
              marks: 1,
            },
          ],
        },
      ],
      readingBandMap: [
        { minRawScore: 0, band: 4 },
        { minRawScore: 1, band: 5 },
        { minRawScore: 2, band: 6 },
      ],
      listeningBandMap: [
        { minRawScore: 0, band: 4 },
        { minRawScore: 1, band: 5 },
      ],
      createdAt: new Date(0).toISOString(),
      updatedAt: new Date(0).toISOString(),
    },
  ],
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
      { label: "Facebook", href: "#" },
      { label: "YouTube", href: "#" },
      { label: "Instagram", href: "#" },
      { label: "LinkedIn", href: "#" },
    ],
  },
};
