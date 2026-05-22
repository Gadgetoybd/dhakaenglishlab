import type { Metadata } from "next";
import Image from "next/image";
import { Bricolage_Grotesque, Hind_Siliguri, Playfair_Display } from "next/font/google";
import IeltsReadingEffects from "@/components/ielts-reading-effects";
import IeltsReadingFormCard from "@/components/ielts-reading-form-card";
import { canonicalMetadata } from "@/lib/canonical-metadata";
import { getSiteContent } from "@/lib/content-repository";
import { buildGoogleAdsConversionSendTo } from "@/lib/google-ads-conversion";
import { pageMetadata, truncateSeoDescription, truncateSeoTitle } from "@/lib/seo-text";
import "./landing.css";

const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["700", "800", "900"],
  style: ["normal", "italic"],
  variable: "--font-ielts-playfair",
  display: "swap",
});

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
  variable: "--font-ielts-bricolage",
  display: "swap",
});

const hindSiliguri = Hind_Siliguri({
  subsets: ["bengali", "latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-ielts-bengali",
  display: "swap",
});

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return {
    ...(await canonicalMetadata("/ielts-reading-admission")),
    ...pageMetadata(
      "IELTS Reading admission | Dhaka English Lab",
      "IELTS Reading coaching in Dhaka: daily practice, expert support, free demo class, and structured lessons to raise your band score.",
      {
        openGraph: {
          title: truncateSeoTitle("Free IELTS Reading demo | Dhaka English Lab"),
          description: truncateSeoDescription(
            "Join a free IELTS Reading demo with PDF notes and recorded support from Dhaka English Lab."
          ),
          type: "website",
        },
      }
    ),
  };
}

const WHATSAPP_NUMBER = "8801976606160";
const FREE_CLASS_LINK = "https://chat.whatsapp.com/JmVEzb8ygkF0ZYUit3tWUS?mode=gi_t";

const COURSE_FOCUS = [
  {
    num: "01",
    icon: "📖",
    iconClass: "i-gold",
    title: "Reading — 101 Passages",
    body:
      "IELTS-এর সবচেয়ে গুরুত্বপূর্ণ ১০১টি Passage ধাপে ধাপে অনুশীলন করুন। প্রতিটি Passage-এ Question Type ভেঙে শেখানো হবে।",
    pillClass: "fc-pill",
    pillLabel: "Core Module",
    featured: true,
  },
  {
    num: "02",
    icon: "📚",
    iconClass: "i-teal",
    title: "1000 Vocabulary Mastery",
    body:
      "মনে রাখার বিশেষ কৌশলে ১০০০ শব্দ আয়ত্তে আনুন। Academic Word List থেকে বাছাই করা সবচেয়ে জরুরি শব্দগুলো।",
    pillClass: "fc-pill",
    pillLabel: "Core Module",
  },
  {
    num: "03",
    icon: "🎯",
    iconClass: "i-sky",
    title: "Smart Question Techniques",
    body:
      "Skimming, Scanning, Matching Headings, True/False/NG — সব ধরনের প্রশ্নের জন্য speed ও accuracy বাড়ানোর টেকনিক।",
    pillClass: "fc-pill is-sky",
    pillLabel: "Bonus",
  },
  {
    num: "04",
    icon: "⏱️",
    iconClass: "i-red",
    title: "Time Management Strategy",
    body:
      "মাত্র ৬০ মিনিটে ৩টি Passage শেষ করার প্রমাণিত strategy। প্রতিটি question-এ সময় বরাদ্দ করার সঠিক পদ্ধতি।",
    pillClass: "fc-pill is-red",
    pillLabel: "Bonus",
  },
];

const FEATURES = [
  {
    title: "Vocabulary শেখার বিশেষ কৌশল",
    body:
      "মনে রাখার proven method ব্যবহার করে ১০০০ Word সহজে আয়ত্ত করুন — flashcard থেকে context learning পর্যন্ত।",
  },
  {
    title: "PDF Lecture Sheet প্রতিটি ক্লাসে",
    body: "প্রতিটি ক্লাসের বিস্তারিত ব্যাখ্যাসহ সুন্দরভাবে তৈরি Lecture Sheet দেওয়া হবে রিভিশনের জন্য।",
  },
  {
    title: "Previous Batch-এর সকল Recording",
    body:
      "ভর্তির সাথে সাথেই আগের সমস্ত Batch-এর Recording পাবেন — যেকোনো সময় যেকোনো জায়গা থেকে দেখুন।",
  },
  {
    title: "Live Zoom + Facebook Recording",
    body: "প্রতিটি ক্লাস Zoom App-এ সরাসরি হবে এবং Facebook Page-এ Recording Upload করা হবে।",
  },
  {
    title: "নিয়মিত পরীক্ষা ও Homework",
    body:
      "প্রতি ক্লাসে Homework ও নিয়মিত পরীক্ষার মাধ্যমে অগ্রগতি মনিটর করা হবে এবং ব্যক্তিগত ফিডব্যাক দেওয়া হবে।",
  },
  {
    title: "Dedicated Support Group",
    body:
      "ক্লাসের বাইরেও প্রশ্ন করতে পারবেন — বিশেষ Facebook Group বা WhatsApp-এ শিক্ষকরা সাহায্য করবেন।",
  },
];

const TEACHERS = [
  {
    initials: "A",
    name: "Asad Sir",
    role: "IELTS Reading Expert",
    avatarBg: "linear-gradient(135deg,#e8c56d,#e8a838)",
    tags: ["Passage Strategies", "Question Types", "Band 7+"],
  },
  {
    initials: "S",
    name: "Sharif Sir",
    role: "Vocabulary Specialist",
    avatarBg: "linear-gradient(135deg,#38bdf8,#0ea5e9)",
    tags: ["1000 Vocabulary", "Memory Techniques", "AWL"],
  },
  {
    initials: "Sh",
    name: "Shakhawoat Sir",
    role: "Technique & Speed Expert",
    avatarBg: "linear-gradient(135deg,#a78bfa,#7c3aed)",
    tags: ["Time Management", "Skimming", "Mock Tests"],
  },
];

const TIMELINE = [
  {
    icon: "📝",
    title: "Admission Form পূরণ করুন",
    body:
      "নিচের ফর্মটি পূরণ করুন। আমাদের টিম WhatsApp-এ যোগাযোগ করবে এবং Batch সম্পর্কে বিস্তারিত জানাবে।",
  },
  {
    icon: "🎯",
    title: "Previous Batch Recording অ্যাক্সেস পান",
    body:
      "ভর্তির সাথে সাথেই আগের সব Batch-এর Recording পেয়ে যাবেন — আগে থেকেই শুরু করতে পারবেন।",
  },
  {
    icon: "📡",
    title: "Live Class ও PDF Sheet",
    body:
      "Zoom-এ সরাসরি ক্লাস, প্রতিটি ক্লাসের PDF Sheet, এবং Facebook-এ Recording — সব এক প্যাকেজে।",
  },
  {
    icon: "🏆",
    title: "পরীক্ষা দিন — Band 7+ অর্জন করুন",
    body:
      "নিয়মিত Mock Test, Homework ও ব্যক্তিগত feedback-এর মাধ্যমে আপনার target Band Score নিশ্চিত করুন।",
  },
];

const PERKS = [
  {
    icon: "📦",
    title: "সাথে সাথে Previous Recording",
    body: "ভর্তির দিনই সব পুরনো Batch-এর ভিডিও পাবেন",
  },
  {
    icon: "📄",
    title: "PDF Lecture Sheet",
    body: "প্রতিটি ক্লাসের ব্যাখ্যাসহ বিস্তারিত নোট",
  },
  {
    icon: "💬",
    title: "WhatsApp Support",
    body: "যেকোনো প্রশ্নের জন্য সরাসরি টিমের সাথে যোগাযোগ",
  },
  {
    icon: "🎯",
    title: "নিয়মিত Mock Test",
    body: "Real exam-এর মতো পরিবেশে নিয়মিত প্রস্তুতি",
  },
];

export default async function IeltsReadingLandingPage() {
  const content = await getSiteContent();
  const googleAdsLeadConversionSendTo = buildGoogleAdsConversionSendTo(
    content.analytics.googleAdsTagId,
    content.analytics.googleAdsLeadConversionLabel
  );
  return (
    <div
      className={`ielts-landing ${playfair.variable} ${bricolage.variable} ${hindSiliguri.variable}`}
      id="ielts-landing-root"
    >
      <canvas className="ielts-bg" aria-hidden="true" />

      {/* NAV */}
      <nav className="ielts-nav">
        <div className="nav-brand">
          <Image
            src="/dhaka-english-lab-logo.png"
            alt="Dhaka English Lab"
            width={180}
            height={62}
            priority
            className="nav-brand-logo"
          />
        </div>
        <a href={FREE_CLASS_LINK} className="nav-cta" target="_blank" rel="noopener noreferrer">
          Join Free Class
        </a>
      </nav>

      {/* HERO */}
      <section className="hero">
        <div className="hero-inner">
          <div className="hero-label">
            <span className="pulse" />
            New Batch — Admission Open Now
          </div>

          <h1>
            Master <em>IELTS Reading</em>
            <br />
            Score 7.0+
          </h1>

          <div className="hero-divider" />

          <p className="hero-tagline">
            Join free IELTS reading classes with 101 passage practice, vocabulary support, and expert
            guidance to improve your score with clear daily structure.
          </p>

          <div className="hero-actions">
            <a
              href={FREE_CLASS_LINK}
              className="btn-gold"
              target="_blank"
              rel="noopener noreferrer"
            >
              <svg
                width="18"
                height="18"
                fill="none"
                stroke="currentColor"
                strokeWidth={2.5}
                viewBox="0 0 24 24"
              >
                <path d="M12 20V4M5 11l7-7 7 7" />
              </svg>
              Join Free Class
            </a>
            <a href="#features" className="btn-ghost">
              কোর্স Details দেখুন
              <svg
                width="16"
                height="16"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                viewBox="0 0 24 24"
              >
                <path d="M5 12h14M12 5l7 7-7 7" />
              </svg>
            </a>
          </div>

          <div className="hero-stats">
            <div className="h-stat">
              <div className="h-stat-num">101</div>
              <div className="h-stat-label">Passages</div>
            </div>
            <div className="h-stat">
              <div className="h-stat-num">1000+</div>
              <div className="h-stat-label">Vocabulary</div>
            </div>
            <div className="h-stat">
              <div className="h-stat-num">3</div>
              <div className="h-stat-label">Expert Mentors</div>
            </div>
            <div className="h-stat">
              <div className="h-stat-num">7.0</div>
              <div className="h-stat-label">Target Band</div>
            </div>
          </div>
        </div>

        <div className="scroll-hint">
          <span>Scroll</span>
          <div className="scroll-track" />
        </div>
      </section>

      {/* MARQUEE */}
      <div className="marquee-wrap" aria-hidden="true">
        <div className="marquee-track">
          {Array.from({ length: 2 }).map((_, dup) => (
            <span key={`marquee-block-${dup}`} style={{ display: "contents" }}>
              <span>Reading Passage <em>·</em></span>
              <span>Vocabulary Mastery <em>·</em></span>
              <span>PDF Lecture Sheet <em>·</em></span>
              <span>Live Zoom Class <em>·</em></span>
              <span>Previous Batch Recording <em>·</em></span>
              <span>Regular Exam <em>·</em></span>
              <span>Facebook Upload <em>·</em></span>
            </span>
          ))}
        </div>
      </div>

      {/* COURSE FOCUS */}
      <section className="sec">
        <div className="ielts-container">
          <div className="ielts-reveal">
            <div className="eyebrow">Course Focus</div>
            <h2 className="sec-title">
              এই কোর্সে <em>যা শিখবেন</em>
            </h2>
            <p className="sec-body">
              দুটি মূল স্তম্ভের উপর সম্পূর্ণ দক্ষতা তৈরি করতে বিশেষভাবে ডিজাইন করা এই কোর্স।
            </p>
          </div>

          <div className="focus-layout">
            {COURSE_FOCUS.map((card, idx) => (
              <div
                key={card.num}
                className={`focus-card ielts-reveal ielts-reveal-d${idx + 1}${
                  card.featured ? " featured" : ""
                }`}
              >
                <div className="fc-num">{card.num}</div>
                <div className={`fc-icon ${card.iconClass}`}>{card.icon}</div>
                <h3>{card.title}</h3>
                <p>{card.body}</p>
                <span className={card.pillClass}>{card.pillLabel}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section className="sec features-bg" id="features">
        <div className="ielts-container">
          <div className="ielts-reveal">
            <div className="eyebrow">কোর্সের সুবিধা</div>
            <h2 className="sec-title">
              আপনি কী কী <em>পাবেন?</em>
            </h2>
            <p className="sec-body">
              প্রতিটি সুবিধা আপনার সাফল্য নিশ্চিত করতে সাবধানে পরিকল্পনা করা হয়েছে।
            </p>
          </div>

          <div className="features-grid">
            {FEATURES.map((feat, idx) => (
              <div
                key={feat.title}
                className={`feat-item ielts-reveal ielts-reveal-d${(idx % 2) + 1}`}
              >
                <div className="feat-arrow-box">▶</div>
                <div className="feat-text">
                  <h4>{feat.title}</h4>
                  <p>{feat.body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* TEACHERS */}
      <section className="sec">
        <div className="ielts-container">
          <div className="ielts-reveal">
            <div className="eyebrow">আমাদের শিক্ষকবৃন্দ</div>
            <h2 className="sec-title">
              ক্লাসগুলো নেবেন <em>যাঁরা</em>
            </h2>
            <p className="sec-body">
              অভিজ্ঞ, নিবেদিতপ্রাণ এবং ফলাফলমুখী তিনজন বিশেষজ্ঞ শিক্ষক আপনাকে গাইড করবেন।
            </p>
          </div>

          <div className="teachers-grid">
            {TEACHERS.map((teacher, idx) => (
              <div
                key={teacher.name}
                className={`teacher-card ielts-reveal ielts-reveal-d${idx + 1}`}
              >
                <div className="tc-top">
                  <div className="tc-avatar" style={{ background: teacher.avatarBg }}>
                    {teacher.initials}
                  </div>
                  <div className="tc-name">{teacher.name}</div>
                  <div className="tc-role">{teacher.role}</div>
                </div>
                <div className="tc-bottom">
                  {teacher.tags.map((tag) => (
                    <span key={tag} className="tc-tag">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="sec features-bg">
        <div className="ielts-container">
          <div className="ielts-reveal">
            <div className="eyebrow">কোর্সের ধাপ</div>
            <h2 className="sec-title">
              কীভাবে <em>কাজ করবে?</em>
            </h2>
            <p className="sec-body">
              Admission থেকে শুরু করে Band Score অর্জন পর্যন্ত — প্রতিটি ধাপ পরিষ্কার।
            </p>
          </div>

          <div className="timeline">
            {TIMELINE.map((step, idx) => (
              <div
                key={step.title}
                className={`tl-item ielts-reveal ielts-reveal-d${idx + 1}`}
              >
                <div className="tl-dot">{step.icon}</div>
                <div className="tl-content">
                  <h4>{step.title}</h4>
                  <p>{step.body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ADMISSION FORM */}
      <section className="sec admission-wrap" id="admission">
        <div className="ielts-container">
          <div className="admission-inner">
            <div className="form-left ielts-reveal">
              <div className="eyebrow">Admission Form</div>
              <h2 className="sec-title" style={{ maxWidth: 420 }}>
                আজই আপনার <em>আসন নিশ্চিত</em> করুন
              </h2>
              <p className="sec-body" style={{ maxWidth: 380 }}>
                সীটসংখ্যা সীমিত। এখনই Admission নিন এবং আপনার IELTS যাত্রা শুরু করুন।
              </p>

              <div className="perks">
                {PERKS.map((perk) => (
                  <div key={perk.title} className="perk-item">
                    <span className="perk-icon">{perk.icon}</span>
                    <div>
                      <strong>{perk.title}</strong>
                      {perk.body}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <IeltsReadingFormCard
              whatsappNumber={WHATSAPP_NUMBER}
              googleAdsLeadConversionSendTo={googleAdsLeadConversionSendTo}
            />
          </div>
        </div>
      </section>

      {/* CONTACT BAR */}
      <div className="contact-bar">
        <p className="contact-label">সরাসরি WhatsApp-এ যোগাযোগ করুন</p>
        <a
          href={FREE_CLASS_LINK}
          className="wa-link"
          target="_blank"
          rel="noopener noreferrer"
        >
          <span className="wa-icon">💬</span>
          Join Free Class
        </a>
      </div>

      <footer className="ielts-footer">
        © {new Date().getFullYear()} <span>IELTS Reading Master Course</span> — All Rights Reserved
      </footer>

      <IeltsReadingEffects containerSelector="#ielts-landing-root" />
    </div>
  );
}
