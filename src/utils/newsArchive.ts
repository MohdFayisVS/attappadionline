import type { NewsPost } from "../types";
import { articleTopic, articleTopics } from "./articleTopics";

type ArchiveCategory = keyof typeof articleTopics | "all";

export function archiveCategoryOptions(): Array<{ value: ArchiveCategory; label: string }> {
  const topics = (Object.keys(articleTopics) as Array<keyof typeof articleTopics>)
    .map(value => ({ value, label: value === "community" ? "Local news" : articleTopics[value].en }));
  return [{ value: "all", label: "All categories" }, ...topics.sort((a, b) => a.label.localeCompare(b.label, "en"))];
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
