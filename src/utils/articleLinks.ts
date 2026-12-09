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
