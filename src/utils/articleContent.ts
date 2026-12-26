import type { NewsPost } from "../types";
import type { ArticleLanguage } from "./articleLinks";
import { NEWS_TIME_ZONE } from "./newsDay.js";

export const articleLanguages = ["ml", "en", "ta"] as const;
export const languageLabel = { ml: "മലയാളം", en: "English", ta: "தமிழ்" };

// Editors can keep a standalone photo note in the stored copy without
// interrupting the report. Only a final, explicitly labelled paragraph is
// treated as a caption; all other prose is retained.
export function splitArticleCaption(body: string) {
  const boundary = /\r?\n[ \t]*\r?\n(?=[^\r\n]+[ \t]*$)/;
  const match = body.trimEnd().split(boundary);
  if (match.length !== 2) return { body, caption: "" };
  const [text, note] = match;
  const label = /^(?:(?:Image|Illustration|Photo(?: credit)?|File photograph|ചിത്രം|ഫയൽ ചിത്രം|படம்|கோப்புப் படம்)(?:[ \t]*\([^\r\n]*?\))?[ \t]*:)[ \t]*\S/i;
  return text.trim() && label.test(note) ? { body: text.trimEnd(), caption: note.trim() } : { body, caption: "" };
}

export function articleCaptionParts(caption: string) {
  return caption.split(/(https:\/\/[^\s<>"']+)/g).filter(Boolean).map(text => {
    if (!text.startsWith("https://")) return { text };
    try {
      const url = new URL(text);
      if (url.protocol === "https:" && !url.username && !url.password) return {
        text: url.hostname === "creativecommons.org" ? "License" : url.hostname === "commons.wikimedia.org" ? "Photo source" : text,
        href: url.href,
      };
    } catch { /* keep malformed text visible and inert */ }
    return { text };
  });
}

// Archive covers generated during the December image refresh. Match the exact
// original cover, not just the story ID, so a later real photo is never mislabelled.
const illustrativeArchiveCovers = new Set([
  "news_1796891899272",
  "news_1796925952099",
  "news_1796979936679",
  "news_1797065894022",
  "news_1797077019944",
  "news_1797138145979",
  "news_1797157037660",
  "news_1797161070752",
  "news_1797239116245",
  "news_1797249583267",
  "news_1797411874426",
  "news_1797500572023",
  "news_1797500592585",
  "news_1797511141095",
  "news_1797584683707",
  "news_1797677645214",
  "news_1797678373336",
  "news_1797686963893",
  "news_1797791869339",
  "news_1797794811176",
  "news_1797841239984",
  "news_1798048987530",
  "news_1798054253369"
]);
export function knownIllustrativeCover(story: Pick<NewsPost,"id"|"image">) {
  if (!illustrativeArchiveCovers.has(story.id)) return false;
  try {
    const url = new URL(story.image, "https://www.attappadionline.in");
    return (url.hostname === "www.attappadionline.in" || url.hostname === "attappadionline.in") &&
      url.pathname === `/news-covers/${story.id}.webp`;
  } catch { return false; }
}
const illustrationCaption = {en:"Illustration: AI-generated visual.",ml:"ചിത്രം: എഐ ഉപയോഗിച്ച് തയ്യാറാക്കിയ പ്രതീകാത്മക ചിത്രം.",ta:"படம்: AI மூலம் உருவாக்கப்பட்ட விளக்கப்படம்."};

export function articleContent(story: NewsPost, lang: ArticleLanguage) {
  const title = lang === "ml" ? story.titleMl : lang === "ta" ? story.titleTa : story.titleEn;
  const body = lang === "ml" ? story.contentMl : lang === "ta" ? story.contentTa : story.contentEn;
  const localized = body || story.contentEn;
  const parts = story.image ? splitArticleCaption(localized) : { body: localized, caption: "" };
  return { title: title || story.titleEn, ...parts, caption: parts.caption || (knownIllustrativeCover(story) ? illustrationCaption[lang] : "") };
}

export function articleDate(publishedAt: string, lang: ArticleLanguage) {
  const date = new Date(publishedAt);
  return Number.isFinite(date.getTime()) ? new Intl.DateTimeFormat(`${lang}-IN`, {
    dateStyle: "long", timeZone: NEWS_TIME_ZONE,
  }).format(date) : "";
}

export const storyLabels = {
  en: { back: "Back to news", card: "Share card", save: "Bookmark", saved: "Bookmarked", related: "More from Attappadi", missing: "Article not found", loading: "Loading article…", unavailable: "Article temporarily unavailable" },
  ml: { back: "വാർത്തകളിലേക്ക്", card: "ഷെയർ കാർഡ്", save: "ബുക്ക്‌മാർക്ക്", saved: "ബുക്ക്‌മാർക്ക് ചെയ്തു", related: "അട്ടപ്പാടിയിലെ കൂടുതൽ വാർത്തകൾ", missing: "വാർത്ത കണ്ടെത്താനായില്ല", loading: "വാർത്ത ലോഡ് ചെയ്യുന്നു…", unavailable: "വാർത്ത താൽക്കാലികമായി ലഭ്യമല്ല" },
  ta: { back: "செய்திகளுக்குத் திரும்பு", card: "ஷேர் கார்டு", save: "சேமி", saved: "சேமிக்கப்பட்டது", related: "அட்டப்பாடியிலிருந்து மேலும் செய்திகள்", missing: "செய்தி கிடைக்கவில்லை", loading: "செய்தி ஏற்றப்படுகிறது…", unavailable: "செய்தி தற்காலிகமாகக் கிடைக்கவில்லை" },
};
