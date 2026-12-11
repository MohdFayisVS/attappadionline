import type { NewsPost } from "../types";
import type { ArticleLanguage } from "./articleLinks";

export const articleTopics = {
  jobs: { en: "Jobs", ml: "തൊഴിൽ", ta: "வேலைவாய்ப்பு" },
  health: { en: "Health", ml: "ആരോഗ്യം", ta: "சுகாதாரம்" },
  transport: { en: "Transport", ml: "ഗതാഗതം", ta: "போக்குவரத்து" },
  education: { en: "Education", ml: "വിദ്യാഭ്യാസം", ta: "கல்வி" },
  welfare: { en: "Welfare", ml: "ക്ഷേമം", ta: "நலத்திட்டங்கள்" },
  crime: { en: "Crime", ml: "കുറ്റകൃത്യം", ta: "குற்றம்" },
  law: { en: "Law", ml: "നിയമം", ta: "சட்டம்" },
  power: { en: "Electricity", ml: "വൈദ്യുതി", ta: "மின்சாரம்" },
  wildlife: { en: "Wildlife", ml: "വന്യജീവികൾ", ta: "வனவிலங்குகள்" },
  missing: { en: "Missing persons", ml: "കാണാതായവർ", ta: "காணாமல் போனவர்கள்" },
  lostFound: { en: "Lost and found", ml: "നഷ്ടപ്പെട്ടതും കണ്ടെത്തിയതും", ta: "தொலைந்ததும் கிடைத்ததும்" },
  weather: { en: "Weather", ml: "കാലാവസ്ഥ", ta: "வானிலை" },
  community: { en: "Community", ml: "നാട്ടുവിശേഷം", ta: "ஊர் செய்திகள்" },
} satisfies Record<string, Record<ArticleLanguage, string>>;

type Topic = keyof typeof articleTopics;

// Topics for stories published before the editor had a topic field.
// An explicit topic from the editor always takes priority.
const archiveTopics: Readonly<Record<string, Topic>> = {
  news_1796465321539: "health",
  news_1796491845081: "crime",
  news_1796491867722: "welfare",
  news_1796558592913: "health",
  news_1796792480771: "health",
  news_1796817615940: "health",
  news_1796891899272: "crime",
  news_1796925952099: "jobs",
};

const sectionLabels = {
  breaking: { en: "Breaking news", ml: "അടിയന്തര വാർത്ത", ta: "அவசரச் செய்தி" },
  latest: { en: "Latest news", ml: "പുതിയ വാർത്തകൾ", ta: "சமீபத்திய செய்திகள்" },
  updates: { en: "Daily updates", ml: "ദിനവാർത്തകൾ", ta: "தினசரிச் செய்திகள்" },
} satisfies Record<NewsPost["category"], Record<ArticleLanguage, string>>;

export function isArticleTopic(value: unknown): value is Topic {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(articleTopics, value);
}

export function articleTopic(story: Pick<NewsPost, "id" | "topic">): Topic | "" {
  if (isArticleTopic(story.topic) || story.topic === "") return story.topic;
  if (story.topic === "police") return "crime"; // Existing stories keep a visible topic without a data migration.
  return Object.prototype.hasOwnProperty.call(archiveTopics, story.id) ? archiveTopics[story.id] : "";
}

export function articleCategoryLabel(story: Pick<NewsPost, "id" | "topic" | "category">, lang: ArticleLanguage) {
  const topic = articleTopic(story);
  if (topic) return articleTopics[topic][lang];
  return Object.prototype.hasOwnProperty.call(sectionLabels, story.category) ? sectionLabels[story.category][lang] : "";
}

export function articleCardLabel(story: Pick<NewsPost, "id" | "topic" | "category">, lang: ArticleLanguage) {
  const topic = articleTopic(story);
  if (topic) return articleTopics[topic][lang];
  return story.category === "breaking" ? sectionLabels.breaking[lang] : "";
}
