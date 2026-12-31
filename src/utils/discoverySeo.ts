import { isArticleLanguage, type ArticleLanguage } from "./articleLinks.js";

export const newsLanguages = ["ml", "en", "ta"] as const;
export const homeTitle = "Attappadi News | അട്ടപ്പാടി വാർത്തകൾ | Attappadi Online";
export const homeDescription = "Latest Attappadi news (അട്ടപ്പാടി വാർത്തകൾ), local updates, notices, bus timings and events from Agali, Mukkali, Pudur, Sholayur, Kottathara, Anaikatty and nearby places.";
export const archiveCopy = {
  ml: { title: "അട്ടപ്പാടി വാർത്തകൾ", description: "അട്ടപ്പാടിയിലെ ഏറ്റവും പുതിയ വാർത്തകളും പഴയ വാർത്തകളും. അഗളി, മുക്കാലി, പുതൂർ, ഷോളയൂർ, കോട്ടത്തറ, ആനക്കട്ടി എന്നിവിടങ്ങളിലെ പ്രാദേശിക വാർത്തകൾ.", latest: "ഇന്നത്തെ വാർത്തകൾ", older: "മറ്റു വാർത്തകൾ", empty: "വാർത്തകളൊന്നും ലഭ്യമല്ല.", all: "എല്ലാ വാർത്തകളും" },
  en: { title: "Attappadi News", description: "Read the latest local news and browse the Attappadi news archive, covering Agali, Mukkali, Pudur, Sholayur, Kottathara, Anaikatty and nearby villages.", latest: "Today's News", older: "More News", empty: "No news is available.", all: "All News" },
  ta: { title: "அட்டப்பாடி செய்திகள்", description: "அட்டப்பாடியின் சமீபத்திய உள்ளூர் செய்திகள் மற்றும் பழைய செய்திகளைப் படிக்கலாம். அகளி, முக்காலி, புதூர், சோலையூர், கோட்டத்தறை, ஆனைகட்டி பகுதிகளின் செய்திகள்.", latest: "இன்றைய செய்திகள்", older: "மற்ற செய்திகள்", empty: "செய்திகள் எதுவும் இல்லை.", all: "அனைத்துச் செய்திகளும்" },
} as const;
export function newsArchivePath(lang: ArticleLanguage) { return `/news/${lang}`; }
export function newsArchiveLanguage(pathname: string): ArticleLanguage | null {
  const match = /^\/news\/(ml|en|ta)\/?$/.exec(pathname);
  return match && isArticleLanguage(match[1]) ? match[1] : null;
}
