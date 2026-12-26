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
  lostFound: { en: "Lost and found", ml: "Lost & Found", ta: "Lost & Found" },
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

// Use a stable English editorial taxonomy, separate from the reading language.
export const articleCategoryPalettes = {
  breaking:  { label: "Breaking News", color: "#ffffff", backgroundColor: "#b91c1c", borderColor: "#b91c1c" },
  crime:     { label: "Crime", color: "#9f1239", backgroundColor: "transparent", borderColor: "transparent" },
  wildlife:  { label: "Wildlife", color: "#166534", backgroundColor: "transparent", borderColor: "transparent" },
  health:    { label: "Health", color: "#115e59", backgroundColor: "transparent", borderColor: "transparent" },
  jobs:      { label: "Jobs", color: "#1e40af", backgroundColor: "transparent", borderColor: "transparent" },
  transport: { label: "Transport", color: "#075985", backgroundColor: "transparent", borderColor: "transparent" },
  education: { label: "Education", color: "#5b21b6", backgroundColor: "transparent", borderColor: "transparent" },
  welfare:   { label: "Welfare", color: "#9a3412", backgroundColor: "transparent", borderColor: "transparent" },
  law:       { label: "Law", color: "#3730a3", backgroundColor: "transparent", borderColor: "transparent" },
  power:     { label: "Electricity", color: "#854d0e", backgroundColor: "transparent", borderColor: "transparent" },
  missing:   { label: "Missing persons", color: "#9d174d", backgroundColor: "transparent", borderColor: "transparent" },
  lostFound: { label: "Lost and found", color: "#92400e", backgroundColor: "transparent", borderColor: "transparent" },
  weather:   { label: "Weather", color: "#155e75", backgroundColor: "transparent", borderColor: "transparent" },
  community: { label: "Community", color: "#3f6212", backgroundColor: "transparent", borderColor: "transparent" },
  updates:   { label: "Updates", color: "#404040", backgroundColor: "transparent", borderColor: "transparent" },
  latest:    { label: "News", color: "#374151", backgroundColor: "transparent", borderColor: "transparent" },
} satisfies Record<Topic | NewsPost["category"], { label: string; color: string; backgroundColor: string; borderColor: string }>;

type CategoryStory = Pick<NewsPost, "id" | "topic" | "category">;
type BadgeKey = keyof typeof articleCategoryPalettes;

export function isArticleTopic(value: unknown): value is Topic {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(articleTopics, value);
}

export function articleTopic(story: Pick<NewsPost, "id" | "topic">): Topic | "" {
  if (isArticleTopic(story.topic) || story.topic === "") return story.topic;
  if (story.topic === "police") return "crime"; // Existing stories keep a visible topic without a data migration.
  return Object.prototype.hasOwnProperty.call(archiveTopics, story.id) ? archiveTopics[story.id] : "";
}

// Breaking stories retain their urgency and red badge even when tagged with a topic.
export function articleCategoryKey(story: CategoryStory, showFallback = false): BadgeKey | "" {
  if (story.category === "breaking") return "breaking";
  const topic = articleTopic(story);
  if (topic) return topic;
  // The archive should not resurrect the old generic "Latest" badge.
  if (showFallback && (story.category === "latest" || story.category === "updates")) return story.category;
  return "";
}

export function articleCategoryBadge(story: CategoryStory, showFallback = false) {
  const key = articleCategoryKey(story, showFallback);
  if (!key) return null;
  const { label, ...style } = articleCategoryPalettes[key];
  return { key, label, style };
}

export function articleCategoryLabel(story: CategoryStory, _lang?: ArticleLanguage) {
  return articleCategoryBadge(story, true)?.label ?? "";
}

export function articleCardLabel(story: CategoryStory, _lang?: ArticleLanguage) {
  return articleCategoryBadge(story)?.label ?? "";
}


// Readable red on white for breaking headlines, not every red-toned topic.
export function breakingHeadlineColor(story: Pick<NewsPost, "category">): string | undefined {
  return story.category === "breaking" ? "#b91c1c" : undefined;
}
