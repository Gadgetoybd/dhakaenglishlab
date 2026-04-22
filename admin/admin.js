const adminForm = document.getElementById("adminForm");
const resetBtn = document.getElementById("resetBtn");
const formatJsonBtn = document.getElementById("formatJsonBtn");
const statusText = document.getElementById("statusText");
const menuBtn = document.getElementById("menuBtn");
const dashboardSidebar = document.getElementById("dashboardSidebar");

const LAST_SAVED_KEY = "del-admin-last-saved";

function setStatus(message, isError = false) {
  statusText.textContent = message;
  statusText.style.color = isError ? "#b12b2a" : "#5b6877";
}

function toLineList(items = []) {
  return items.join("\n");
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

function parseLineList(fieldId) {
  const element = document.getElementById(fieldId);
  return element.value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

function formatListField(fieldId) {
  const element = document.getElementById(fieldId);
  const lines = parseLineList(fieldId);
  element.value = lines.join("\n");
}

function parsePipeObjects(fieldId, keys) {
  const lines = parseLineList(fieldId);
  return lines.map((line, index) => {
    const parts = line.split("|").map((p) => p.trim());
    if (parts.length < keys.length) {
      throw new Error(
        `Line ${index + 1} in "${fieldId}" needs ${keys.length} parts separated by "|".`
      );
    }
    const item = {};
    keys.forEach((key, i) => {
      item[key] = parts[i] || "";
    });
    return item;
  });
}

function toPipeLines(items = [], keys = []) {
  return items
    .map((item) => keys.map((key) => item?.[key] ?? "").join(" | "))
    .join("\n");
}

function updateOverviewStats(data) {
  const setText = (id, value) => {
    const el = document.getElementById(id);
    if (el) el.textContent = String(value);
  };

  const skillTracksCount = filterRedundantSkillTestDuplicates(data.skillTracks || []).length;
  const lessonsCount = (data.featuredLessons || []).length;
  const blogsCount = (data.blogs || []).length;
  const faqCount = (data.faq || []).length;

  setText("statCategories", skillTracksCount);
  setText("statLessons", lessonsCount);
  setText("statBlogs", blogsCount);
  setText("statFaq", faqCount);

  const sections = [
    data.branding,
    data.hero,
    data.skillTracks,
    data.featuredLessons,
    data.whyChoose,
    data.testimonials,
    data.blogs,
    data.faq,
    data.newsletter,
    data.contact,
    data.footer
  ];
  const activeSections = sections.filter((section) => {
    if (Array.isArray(section)) return section.length > 0;
    return Boolean(section && Object.keys(section).length);
  }).length;

  const healthPercent = Math.round((activeSections / sections.length) * 100);
  const progress = document.getElementById("healthProgress");
  const label = document.getElementById("healthLabel");
  if (progress) progress.style.width = `${healthPercent}%`;
  if (label) label.textContent = `${healthPercent}%`;
}

function refreshLastSavedStatus() {
  const lastSavedText = document.getElementById("lastSavedText");
  const lastSaved = localStorage.getItem(LAST_SAVED_KEY);
  if (!lastSavedText) return;
  if (!lastSaved) {
    lastSavedText.textContent = "No recent save";
    return;
  }
  lastSavedText.textContent = `Last saved: ${new Date(lastSaved).toLocaleString()}`;
}

function fillForm() {
  const data = getSiteData();

  document.getElementById("siteName").value = data.branding?.siteName || "";
  document.getElementById("logoText").value = data.branding?.logoText || "";
  document.getElementById("pageTitle").value = data.branding?.pageTitle || "";
  document.getElementById("whatsappNumber").value = data.branding?.whatsappNumber || "";
  document.getElementById("metaDescription").value = data.branding?.metaDescription || "";

  document.getElementById("heroEyebrowInput").value = data.hero?.eyebrow || "";
  document.getElementById("heroTitleInput").value = data.hero?.title || "";
  document.getElementById("heroSubtitleInput").value = data.hero?.subtitle || "";
  document.getElementById("heroCtaPrimaryLabel").value = data.hero?.ctaPrimary?.label || "";
  document.getElementById("heroCtaPrimaryHref").value = data.hero?.ctaPrimary?.href || "";
  document.getElementById("heroCtaSecondaryLabel").value = data.hero?.ctaSecondary?.label || "";
  document.getElementById("heroCtaSecondaryHref").value = data.hero?.ctaSecondary?.href || "";
  document.getElementById("heroFocusTitleInput").value = data.hero?.focusTitle || "";
  document.getElementById("heroFocusLinkLabel").value = data.hero?.focusLink?.label || "";
  document.getElementById("heroFocusLinkHref").value = data.hero?.focusLink?.href || "";
  document.getElementById("heroBadgesInput").value = toLineList(data.hero?.badges || []);
  document.getElementById("heroFocusItemsInput").value = toLineList(data.hero?.focusItems || []);

  const migratedTracks =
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
  document.getElementById("skillTracksInput").value = toLineList(
    filterRedundantSkillTestDuplicates(migratedTracks)
  );
  document.getElementById("lessonsInput").value = toPipeLines(data.featuredLessons || [], [
    "title",
    "description",
    "image",
    "link"
  ]);
  document.getElementById("whyChooseInput").value = toPipeLines(data.whyChoose || [], [
    "title",
    "description"
  ]);
  document.getElementById("testimonialsInput").value = toPipeLines(
    data.testimonials || [],
    ["quote", "name"]
  );
  document.getElementById("blogsInput").value = toPipeLines(data.blogs || [], [
    "title",
    "excerpt",
    "link"
  ]);
  document.getElementById("faqInput").value = toPipeLines(data.faq || [], [
    "question",
    "answer"
  ]);

  document.getElementById("newsletterTitleInput").value = data.newsletter?.title || "";
  document.getElementById("newsletterDescriptionInput").value = data.newsletter?.description || "";
  document.getElementById("newsletterButtonInput").value = data.newsletter?.buttonLabel || "";

  document.getElementById("contactTitleInput").value = data.contact?.title || "";
  document.getElementById("contactDescriptionInput").value = data.contact?.description || "";
  document.getElementById("contactEmailInput").value = data.contact?.email || "";
  document.getElementById("contactPhoneInput").value = data.contact?.phone || "";
  document.getElementById("contactLocationInput").value = data.contact?.location || "";

  document.getElementById("footerBrandNameInput").value = data.footer?.brandName || "";
  document.getElementById("footerAboutInput").value = data.footer?.about || "";
  document.getElementById("footerQuickLinksInput").value = toPipeLines(
    data.footer?.quickLinks || [],
    ["label", "href"]
  );
  document.getElementById("footerSocialLinksInput").value = toPipeLines(
    data.footer?.socialLinks || [],
    ["label", "href"]
  );

  updateOverviewStats(data);
  refreshLastSavedStatus();
}

function buildDataFromForm() {
  const existing = getSiteData();

  return {
    ...existing,
    branding: {
      siteName: document.getElementById("siteName").value.trim(),
      logoText: document.getElementById("logoText").value.trim(),
      pageTitle: document.getElementById("pageTitle").value.trim(),
      whatsappNumber: document.getElementById("whatsappNumber").value.trim(),
      metaDescription: document.getElementById("metaDescription").value.trim()
    },
    hero: {
      eyebrow: document.getElementById("heroEyebrowInput").value.trim(),
      title: document.getElementById("heroTitleInput").value.trim(),
      subtitle: document.getElementById("heroSubtitleInput").value.trim(),
      ctaPrimary: {
        label: document.getElementById("heroCtaPrimaryLabel").value.trim(),
        href: document.getElementById("heroCtaPrimaryHref").value.trim()
      },
      ctaSecondary: {
        label: document.getElementById("heroCtaSecondaryLabel").value.trim(),
        href: document.getElementById("heroCtaSecondaryHref").value.trim()
      },
      badges: parseLineList("heroBadgesInput"),
      focusTitle: document.getElementById("heroFocusTitleInput").value.trim(),
      focusItems: parseLineList("heroFocusItemsInput"),
      focusLink: {
        label: document.getElementById("heroFocusLinkLabel").value.trim(),
        href: document.getElementById("heroFocusLinkHref").value.trim()
      }
    },
    skillTracks: filterRedundantSkillTestDuplicates(parseLineList("skillTracksInput")),
    featuredLessons: parsePipeObjects("lessonsInput", [
      "title",
      "description",
      "image",
      "link"
    ]),
    whyChoose: parsePipeObjects("whyChooseInput", ["title", "description"]),
    testimonials: parsePipeObjects("testimonialsInput", ["quote", "name"]),
    blogs: parsePipeObjects("blogsInput", ["title", "excerpt", "link"]),
    faq: parsePipeObjects("faqInput", ["question", "answer"]),
    newsletter: {
      title: document.getElementById("newsletterTitleInput").value.trim(),
      description: document.getElementById("newsletterDescriptionInput").value.trim(),
      buttonLabel: document.getElementById("newsletterButtonInput").value.trim()
    },
    contact: {
      title: document.getElementById("contactTitleInput").value.trim(),
      description: document.getElementById("contactDescriptionInput").value.trim(),
      email: document.getElementById("contactEmailInput").value.trim(),
      phone: document.getElementById("contactPhoneInput").value.trim(),
      location: document.getElementById("contactLocationInput").value.trim()
    },
    footer: {
      brandName: document.getElementById("footerBrandNameInput").value.trim(),
      about: document.getElementById("footerAboutInput").value.trim(),
      quickLinks: parsePipeObjects("footerQuickLinksInput", ["label", "href"]),
      socialLinks: parsePipeObjects("footerSocialLinksInput", ["label", "href"])
    }
  };
}

adminForm?.addEventListener("submit", (event) => {
  event.preventDefault();
  try {
    const data = buildDataFromForm();
    saveSiteData(data);
    localStorage.setItem(LAST_SAVED_KEY, new Date().toISOString());
    updateOverviewStats(data);
    refreshLastSavedStatus();
    setStatus("Saved successfully. Open website to see updates.");
  } catch (error) {
    setStatus(error.message, true);
  }
});

formatJsonBtn?.addEventListener("click", () => {
  try {
    formatListField("heroBadgesInput");
    formatListField("heroFocusItemsInput");
    formatListField("skillTracksInput");
    formatListField("lessonsInput");
    formatListField("whyChooseInput");
    formatListField("testimonialsInput");
    formatListField("blogsInput");
    formatListField("faqInput");
    formatListField("footerQuickLinksInput");
    formatListField("footerSocialLinksInput");
    setStatus("List fields cleaned.");
  } catch (error) {
    setStatus(error.message, true);
  }
});

resetBtn?.addEventListener("click", () => {
  const confirmed = window.confirm(
    "Reset all website content to default? This cannot be undone."
  );
  if (!confirmed) return;
  resetSiteData();
  localStorage.removeItem(LAST_SAVED_KEY);
  fillForm();
  setStatus("Reset completed.");
});

menuBtn?.addEventListener("click", () => {
  dashboardSidebar?.classList.toggle("open");
});

fillForm();
