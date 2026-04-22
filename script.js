const body = document.body;
const themeToggle = document.getElementById("themeToggle");
const themeIcon = document.querySelector(".theme-icon");
const menuToggle = document.getElementById("menuToggle");
const navPanel = document.getElementById("navPanel");
const searchInput = document.getElementById("siteSearch");
const newsletterForm = document.getElementById("newsletterForm");
const contactForm = document.getElementById("contactForm");

function escapeHtml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function renderListLinks(items = []) {
  return items
    .map(
      (item) =>
        `<li><a href="${escapeHtml(item.href || "#")}">${escapeHtml(
          item.label || "Link"
        )}</a></li>`
    )
    .join("");
}

function uniqueTextList(items = []) {
  const seen = new Set();
  return items
    .map((item) => String(item || "").trim())
    .filter((item) => {
      if (!item) return false;
      const key = item.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

function filterRedundantSkillTestDuplicates(items = []) {
  const list = uniqueTextList(items);
  const lower = new Set(list.map((s) => s.toLowerCase()));
  return list.filter((track) => {
    const key = track.toLowerCase();
    const m = key.match(/^(.+)\s+test$/);
    if (!m) return true;
    const base = m[1].trim();
    return !base || !lower.has(base);
  });
}

function applySiteContent() {
  if (typeof getSiteData !== "function") return;
  const data = getSiteData();

  document.title = data.branding?.pageTitle || document.title;

  const metaDescription = document.querySelector('meta[name="description"]');
  if (metaDescription && data.branding?.metaDescription) {
    metaDescription.setAttribute("content", data.branding.metaDescription);
  }

  const logoText = document.querySelector(".logo-text");
  if (logoText) logoText.textContent = data.branding?.logoText || data.branding?.siteName || "Dhaka English Lab";

  const heroEyebrow = document.getElementById("heroEyebrow");
  const heroTitle = document.getElementById("heroTitle");
  const heroSubtitle = document.getElementById("heroSubtitle");
  const heroCtaPrimary = document.getElementById("heroCtaPrimary");
  const heroCtaSecondary = document.getElementById("heroCtaSecondary");
  const heroBadges = document.getElementById("heroBadges");
  const heroFocusTitle = document.getElementById("heroFocusTitle");
  const heroFocusList = document.getElementById("heroFocusList");
  const heroFocusLink = document.getElementById("heroFocusLink");

  if (heroEyebrow) heroEyebrow.textContent = data.hero?.eyebrow || "";
  if (heroTitle) heroTitle.textContent = data.hero?.title || "";
  if (heroSubtitle) heroSubtitle.textContent = data.hero?.subtitle || "";
  if (heroCtaPrimary) {
    heroCtaPrimary.textContent = data.hero?.ctaPrimary?.label || "Start Learning";
    heroCtaPrimary.href = data.hero?.ctaPrimary?.href || "#categories";
  }
  if (heroCtaSecondary) {
    heroCtaSecondary.textContent = data.hero?.ctaSecondary?.label || "Free Tips";
    heroCtaSecondary.href = data.hero?.ctaSecondary?.href || "#newsletter";
  }
  if (heroBadges) {
    heroBadges.innerHTML = (data.hero?.badges || [])
      .map((badge) => `<li>${escapeHtml(badge)}</li>`)
      .join("");
  }
  if (heroFocusTitle) heroFocusTitle.textContent = data.hero?.focusTitle || "Today's Focus";
  if (heroFocusList) {
    heroFocusList.innerHTML = (data.hero?.focusItems || [])
      .map((item) => `<li>${escapeHtml(item)}</li>`)
      .join("");
  }
  if (heroFocusLink) {
    heroFocusLink.textContent = data.hero?.focusLink?.label || "View featured lessons →";
    heroFocusLink.href = data.hero?.focusLink?.href || "#lessons";
  }

  const categoriesGrid = document.getElementById("categoriesGrid");
  if (categoriesGrid) {
    const rawTracks =
      data.skillTracks && data.skillTracks.length
        ? data.skillTracks
        : [
            ...(data.categories || []).map((item) =>
              typeof item === "string" ? item : item?.title
            ),
            ...(data.ieltsSkills || []).map((item) =>
              typeof item === "string" ? item : item?.title
            )
          ].filter(Boolean);

    const tracks = filterRedundantSkillTestDuplicates(rawTracks);

    categoriesGrid.innerHTML = tracks
      .map(
        (item) => `
          <article class="card reveal">
            <h3>${escapeHtml(item)}</h3>
          </article>
        `
      )
      .join("");
  }

  const lessonsGrid = document.getElementById("lessonsGrid");
  if (lessonsGrid) {
    lessonsGrid.innerHTML = (data.featuredLessons || [])
      .map(
        (item) => `
          <article class="lesson-card reveal">
            <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.title)}" loading="lazy" />
            <div class="lesson-content">
              <h3>${escapeHtml(item.title)}</h3>
              <p>${escapeHtml(item.description)}</p>
              <a href="${escapeHtml(item.link || "#")}" class="btn btn-ghost">Read More</a>
            </div>
          </article>
        `
      )
      .join("");
  }

  const whyGrid = document.getElementById("whyGrid");
  if (whyGrid) {
    whyGrid.innerHTML = (data.whyChoose || [])
      .map(
        (item) => `
          <article class="mini-card reveal">
            <h3>${escapeHtml(item.title)}</h3>
            <p>${escapeHtml(item.description)}</p>
          </article>
        `
      )
      .join("");
  }

  const testimonialGrid = document.getElementById("testimonialGrid");
  if (testimonialGrid) {
    testimonialGrid.innerHTML = (data.testimonials || [])
      .map(
        (item) => `
          <blockquote class="testimonial reveal">
            <p>"${escapeHtml(item.quote)}"</p>
            <cite>— ${escapeHtml(item.name)}</cite>
          </blockquote>
        `
      )
      .join("");
  }

  const faqList = document.getElementById("faqList");
  if (faqList) {
    faqList.innerHTML = (data.faq || [])
      .map(
        (item) => `
          <details class="faq-item reveal">
            <summary>${escapeHtml(item.question)}</summary>
            <p>${escapeHtml(item.answer)}</p>
          </details>
        `
      )
      .join("");
  }

  const newsletterTitle = document.getElementById("newsletterTitle");
  const newsletterDescription = document.getElementById("newsletterDescription");
  const newsletterButton = document.getElementById("newsletterButton");
  if (newsletterTitle) newsletterTitle.textContent = data.newsletter?.title || "";
  if (newsletterDescription) newsletterDescription.textContent = data.newsletter?.description || "";
  if (newsletterButton) newsletterButton.textContent = data.newsletter?.buttonLabel || "Subscribe";

  const contactTitle = document.getElementById("contactTitle");
  const contactDescription = document.getElementById("contactDescription");
  const contactEmail = document.getElementById("contactEmail");
  const contactPhone = document.getElementById("contactPhone");
  const contactLocation = document.getElementById("contactLocation");
  if (contactTitle) contactTitle.textContent = data.contact?.title || "";
  if (contactDescription) contactDescription.textContent = data.contact?.description || "";
  if (contactEmail) contactEmail.textContent = `Email: ${data.contact?.email || ""}`;
  if (contactPhone) contactPhone.textContent = `Phone: ${data.contact?.phone || ""}`;
  if (contactLocation) contactLocation.textContent = `Location: ${data.contact?.location || ""}`;

  const footerBrandName = document.getElementById("footerBrandName");
  const footerAboutText = document.getElementById("footerAboutText");
  const footerQuickLinks = document.getElementById("footerQuickLinks");
  const footerSocialLinks = document.getElementById("footerSocialLinks");
  if (footerBrandName) footerBrandName.textContent = data.footer?.brandName || data.branding?.siteName || "";
  if (footerAboutText) footerAboutText.textContent = data.footer?.about || "";
  if (footerQuickLinks) footerQuickLinks.innerHTML = renderListLinks(data.footer?.quickLinks);
  if (footerSocialLinks) footerSocialLinks.innerHTML = renderListLinks(data.footer?.socialLinks);

  const whatsappBtn = document.getElementById("whatsappBtn");
  if (whatsappBtn) whatsappBtn.href = `https://wa.me/${data.branding?.whatsappNumber || ""}`;
}

const savedTheme = localStorage.getItem("del-theme");
if (savedTheme === "dark") {
  body.classList.add("dark");
  if (themeIcon) themeIcon.textContent = "☀️";
}

themeToggle?.addEventListener("click", () => {
  body.classList.toggle("dark");
  const darkEnabled = body.classList.contains("dark");
  localStorage.setItem("del-theme", darkEnabled ? "dark" : "light");
  if (themeIcon) themeIcon.textContent = darkEnabled ? "☀️" : "🌙";
});

menuToggle?.addEventListener("click", () => {
  const isOpen = navPanel.classList.toggle("open");
  menuToggle.setAttribute("aria-expanded", String(isOpen));
});

document.querySelectorAll(".nav-links a").forEach((link) => {
  link.addEventListener("click", () => {
    navPanel.classList.remove("open");
    menuToggle.setAttribute("aria-expanded", "false");
  });
});

searchInput?.addEventListener("keydown", (event) => {
  if (event.key !== "Enter") return;
  event.preventDefault();
  const query = searchInput.value.trim().toLowerCase();
  if (!query) return;

  const searchableCards = Array.from(
    document.querySelectorAll(".card, .lesson-card")
  );
  const firstMatch = searchableCards.find((card) =>
    card.textContent.toLowerCase().includes(query)
  );

  if (firstMatch) {
    firstMatch.scrollIntoView({ behavior: "smooth", block: "center" });
    firstMatch.style.outline = "2px solid var(--primary)";
    setTimeout(() => {
      firstMatch.style.outline = "";
    }, 1400);
  } else {
    alert("No matching lessons found yet. Try another keyword.");
  }
});

newsletterForm?.addEventListener("submit", (event) => {
  event.preventDefault();
  alert("Thanks for subscribing! Weekly tips are on the way.");
  newsletterForm.reset();
});

contactForm?.addEventListener("submit", (event) => {
  event.preventDefault();
  alert("Message sent. We will get back to you shortly.");
  contactForm.reset();
});

function initReveal() {
  const revealItems = document.querySelectorAll(".reveal");
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("in-view");
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.12 }
  );

  revealItems.forEach((item) => observer.observe(item));
}

applySiteContent();
initReveal();
