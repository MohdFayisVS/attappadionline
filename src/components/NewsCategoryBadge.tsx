import type { NewsPost } from "../types";
import { articleCategoryBadge } from "../utils/articleTopics";

export default function NewsCategoryBadge({ story, showFallback = false }: {
  story: Pick<NewsPost, "id" | "topic" | "category">;
  showFallback?: boolean;
}) {
  const badge = articleCategoryBadge(story, showFallback);
  if (!badge) return null;
  return <span lang="en" data-category={badge.key} className="ao-category-badge ao-fixed-ui" style={badge.style}>{badge.label}</span>;
}
