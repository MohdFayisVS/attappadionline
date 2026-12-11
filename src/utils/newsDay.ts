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

// Firestore stores publishedAt as a UTC ISO string. The second-prefix bounds
// also include timestamps at the start with or without fractional seconds.
export function newsDayBounds(now: Date): { from: string; until: string } {
  const dayMs = 86_400_000;
  const keralaOffsetMs = (5 * 60 + 30) * 60_000;
  const start = Math.floor((now.getTime() + keralaOffsetMs) / dayMs) * dayMs - keralaOffsetMs;
  return {
    from: new Date(start).toISOString().slice(0, 19),
    until: new Date(start + dayMs).toISOString().slice(0, 19),
  };
}

export type NewsTab = "all" | "breaking" | "latest" | "updates";

export function newsSectionForTab(tab: NewsTab): "news" | "latest-updates" {
  return tab === "latest" || tab === "updates" ? "latest-updates" : "news";
}

export function matchesNewsSection(
  post: { category: string; publishedAt: string },
  tab: NewsTab,
  today: string,
  todayOnly = false
): boolean {
  if (tab === "updates" || tab === "latest") return isNewsOnDay(post.publishedAt, today);
  if (tab !== "all" && post.category !== tab) return false;
  return !todayOnly || isNewsOnDay(post.publishedAt, today);
}
