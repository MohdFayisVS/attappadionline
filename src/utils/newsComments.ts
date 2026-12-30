/** A single discussion is shared by the Malayalam, English and Tamil article URLs. */
export interface NewsComment {
  id: string;
  articleId: string;
  authorName: string;
  text: string;
  publishedAt: string;
}
export interface AdminNewsComment extends NewsComment {
  articleTitleEn: string | null;
  articleTitleMl: string | null;
  articleExists: boolean;
}
export interface CommentPage<T extends NewsComment = NewsComment> {
  comments: T[];
  nextCursor: string | null;
}
export const COMMENT_NAME_MAX = 60;
export const COMMENT_TEXT_MAX = 1000;
export function commentDate(iso: string, lang: "ml" | "ta" | "en" = "en") {
  return new Intl.DateTimeFormat(lang === "ml" ? "ml-IN" : lang === "ta" ? "ta-IN" : "en-IN", {
    dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata",
  }).format(new Date(iso));
}
