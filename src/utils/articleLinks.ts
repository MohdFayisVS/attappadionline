const ARTICLE_PREFIX = "#article-";

export type ArticleLanguage = "ml" | "en" | "ta";

export function isArticleLanguage(value: unknown): value is ArticleLanguage {
  return value === "ml" || value === "en" || value === "ta";
}

export function validStoryId(value: unknown): value is string {
  return typeof value === "string" && /^[\w-]{1,150}$/.test(value);
}

export function articleIdFromHash(hash: string): string | null {
  if (!hash.startsWith(ARTICLE_PREFIX)) return null;
  try {
    return decodeURIComponent(hash.slice(ARTICLE_PREFIX.length)) || null;
  } catch {
    return null;
  }
}

export function articleHash(id: string): string {
  return ARTICLE_PREFIX + encodeURIComponent(id);
}

export function findLinkedArticle<T extends { id: string }>(
  articles: readonly T[],
  id: string,
  recentArticles: readonly T[] = []
): T | null {
  return articles.find(article => article.id === id)
    ?? recentArticles.find(article => article.id === id)
    ?? null;
}

export function articleLocation(location: Pick<Location, "pathname" | "search" | "hash">):
  { id: string; language: ArticleLanguage | null } | null {
  if (location.hash === "#admin-portal-attappadi") return null;
  const route = /^\/news\/(ml|en|ta)\/([\w-]{1,150})\/?$/.exec(location.pathname);
  if (route && isArticleLanguage(route[1])) return { id: route[2], language: route[1] };
  const params = new URLSearchParams(location.search);
  const id = location.hash
    ? articleIdFromHash(location.hash)
    : params.get("article") || (params.get("activeSection") === "news" ? params.get("id") : null);
  if (!id) return null;
  const language = params.get("lang");
  return { id, language: isArticleLanguage(language) ? language : null };
}

export function articlePath(id: string, language: ArticleLanguage): string {
  return `/news/${language}/${encodeURIComponent(id)}`;
}

export function articleShareUrl(origin: string, id: string, language: ArticleLanguage): string {
  return new URL(articlePath(id, language), origin).href;
}

export function withoutArticleLink(href: string): string {
  const url = new URL(href);
  if (!articleLocation(url)) return url.href;
  if (url.pathname.startsWith("/news/")) url.pathname = "/";
  url.searchParams.delete("article");
  url.searchParams.delete("lang");
  if (url.searchParams.get("activeSection") === "news") {
    url.searchParams.delete("activeSection");
    url.searchParams.delete("id");
  }
  if (articleIdFromHash(url.hash)) url.hash = "";
  return url.href;
}
