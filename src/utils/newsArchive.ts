import type { NewsPost } from "../types";
import type { ArticleLanguage } from "./articleLinks";
import { articleTopic, articleTopics } from "./articleTopics";

type ArchiveCategory = keyof typeof articleTopics | "all";

export function archiveCategoryOptions(lang: ArticleLanguage): Array<{ value: ArchiveCategory; label: string }> {
  const topics = (Object.keys(articleTopics) as Array<keyof typeof articleTopics>)
    .map(value => ({ value, label: value === "community" && lang === "en" ? "Local news" : articleTopics[value][lang] }));
  const all = { en: "All categories", ml: "എല്ലാ വിഭാഗങ്ങളും", ta: "அனைத்துப் பிரிவுகளும்" };
  return [{ value: "all", label: all[lang] }, ...topics.sort((a, b) => a.label.localeCompare(b.label, lang))];
}

export function archiveNews(posts: NewsPost[], category: string): NewsPost[] {
  const timestamp = (s: string) => {
    const parsed = Date.parse(s);
    return Number.isFinite(parsed) ? parsed : Number.NEGATIVE_INFINITY;
  };
  return posts
    .filter(post => category === "all" || articleTopic(post) === category)
    .sort((a, b) => {
      const first = timestamp(a.publishedAt);
      const second = timestamp(b.publishedAt);
      return first === second ? 0 : first < second ? 1 : -1;
    });
}
