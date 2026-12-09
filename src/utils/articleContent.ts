import type { NewsPost } from "../types";
import type { ArticleLanguage } from "./articleLinks";
import { NEWS_TIME_ZONE } from "./newsDay.js";

export const articleLanguages = ["ml", "en", "ta"] as const;
export const languageLabel = { ml: "മലയാളം", en: "English", ta: "தமிழ்" };

export function articleContent(story: NewsPost, lang: ArticleLanguage) {
  const title = lang === "ml" ? story.titleMl : lang === "ta" ? story.titleTa : story.titleEn;
  const body = lang === "ml" ? story.contentMl : lang === "ta" ? story.contentTa : story.contentEn;
  return { title: title || story.titleEn, body: body || story.contentEn };
}

export function articleDate(publishedAt: string, lang: ArticleLanguage) {
  const date = new Date(publishedAt);
  return Number.isFinite(date.getTime()) ? new Intl.DateTimeFormat(`${lang}-IN`, {
    dateStyle: "long", timeZone: NEWS_TIME_ZONE,
  }).format(date) : "";
}

export const storyLabels = {
  en: { back: "Back to news", news: "Local news", card: "Share card", save: "Bookmark", saved: "Bookmarked", related: "More from Attappadi", missing: "Article not found", loading: "Loading article…", unavailable: "Article temporarily unavailable" },
  ml: { back: "വാർത്തകളിലേക്ക്", news: "പ്രാദേശിക വാർത്ത", card: "വാർത്താ കാർഡ്", save: "ബുക്ക്‌മാർക്ക്", saved: "ബുക്ക്‌മാർക്ക് ചെയ്തു", related: "അട്ടപ്പാടിയിലെ കൂടുതൽ വാർത്തകൾ", missing: "വാർത്ത കണ്ടെത്താനായില്ല", loading: "വാർത്ത ലോഡ് ചെയ്യുന്നു…", unavailable: "വാർത്ത താൽക്കാലികമായി ലഭ്യമല്ല" },
  ta: { back: "செய்திகளுக்குத் திரும்பு", news: "உள்ளூர் செய்தி", card: "செய்தி அட்டை", save: "சேமி", saved: "சேமிக்கப்பட்டது", related: "அட்டப்பாடியிலிருந்து மேலும் செய்திகள்", missing: "செய்தி கிடைக்கவில்லை", loading: "செய்தி ஏற்றப்படுகிறது…", unavailable: "செய்தி தற்காலிகமாகக் கிடைக்கவில்லை" },
};
