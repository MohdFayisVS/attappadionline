const ARTICLE_PREFIX = "#article-";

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
  id: string
): T | null {
  return articles.find(article => article.id === id) ?? null;
}

export type ArticleLanguage = "ml" | "en" | "ta";

export function articleLocation(location: Pick<Location, "search" | "hash">):
  { id: string; language: ArticleLanguage | null } | null {
  const params = new URLSearchParams(location.search);
  const id = location.hash
    ? articleIdFromHash(location.hash)
    : params.get("article") || (params.get("activeSection") === "news" ? params.get("id") : null);
  if (!id) return null;
  const language = params.get("lang");
  return { id, language: language === "ml" || language === "en" || language === "ta" ? language : null };
}

export function articleShareUrl(origin: string, id: string, language: ArticleLanguage): string {
  const url = new URL("/", origin);
  url.searchParams.set("article", id);
  url.searchParams.set("lang", language);
  return url.href;
}

export function withoutArticleLink(href: string): string {
  const url = new URL(href);
  if (!articleLocation(url)) return url.href;
  url.searchParams.delete("article");
  url.searchParams.delete("lang");
  if (url.searchParams.get("activeSection") === "news") {
    url.searchParams.delete("activeSection");
    url.searchParams.delete("id");
  }
  if (articleIdFromHash(url.hash)) url.hash = "";
  return url.href;
}
