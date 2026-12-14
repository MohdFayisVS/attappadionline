import { isArticleLanguage, validStoryId, type ArticleLanguage } from "./articleLinks";

export function noticePath(id: string, language: ArticleLanguage): string {
  return `/notices/${language}/${encodeURIComponent(id)}`;
}

export function noticeLocation(location: Pick<Location, "pathname" | "search" | "hash">): { id: string; language: ArticleLanguage } | null {
  if (location.hash === "#admin-portal-attappadi") return null;
  const route = /^\/notices\/(ml|en|ta)\/([\w-]{1,150})\/?$/.exec(location.pathname);
  if (route && isArticleLanguage(route[1])) return { id: route[2], language: route[1] };
  if (location.pathname !== "/") return null;
  const params = new URLSearchParams(location.search);
  const id = params.get("id");
  if (params.get("activeSection") !== "notices" || !validStoryId(id)) return null;
  const lang = params.get("lang");
  return { id, language: isArticleLanguage(lang) ? lang : "ml" };
}
