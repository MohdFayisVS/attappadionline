export const NEWS_TIME_ZONE = "Asia/Kolkata";

const newsDayFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: NEWS_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function newsDay(date: Date): string {
  return Number.isFinite(date.getTime()) ? newsDayFormatter.format(date) : "";
}

export function isNewsOnDay(publishedAt: string, day: string): boolean {
  return Boolean(day) && newsDay(new Date(publishedAt)) === day;
}

export type NewsTab = "all" | "breaking" | "latest" | "updates";

export function matchesNewsSection(
  post: { category: string; publishedAt: string },
  tab: NewsTab,
  today: string,
  todayOnly = false
): boolean {
  if (tab === "updates") return isNewsOnDay(post.publishedAt, today);
  if (tab !== "all" && post.category !== tab) return false;
  return !(todayOnly || tab === "latest") || isNewsOnDay(post.publishedAt, today);
}
