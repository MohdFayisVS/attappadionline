import type { NewsPost } from "../types.js";

// Only real editorial changes should influence Google’s freshness signal.
const textFields = ["titleEn","titleMl","titleTa","contentEn","contentMl","contentTa","category","topic"] as const;
const normalized = (value: unknown) => typeof value === "string" ? value.replace(/\s+/g," ").trim() : "";
const regionKey = (regions: unknown) => Array.isArray(regions) ? [...new Set(regions.filter(x => typeof x === "string"))].sort().join("\u0000") : "";
export function hasSignificantArticleEdit(previous: NewsPost, next: NewsPost): boolean {
  return textFields.some(key => normalized(previous[key]) !== normalized(next[key]))
    || normalized(previous.image) !== normalized(next.image)
    || regionKey(previous.regions) !== regionKey(next.regions);
}
export function articleDateModified(story: Pick<NewsPost,"publishedAt"|"modifiedAt">): string | undefined {
  const time=typeof story.modifiedAt==="string"?Date.parse(story.modifiedAt):NaN;
  const published=Date.parse(story.publishedAt);
  return Number.isFinite(time)&&Number.isFinite(published)&&time>=published ? new Date(time).toISOString():undefined;
}
export function articleLastmod(story: Pick<NewsPost,"publishedAt"|"modifiedAt">): string {
  return articleDateModified(story) || (typeof story.publishedAt==="string"&&Number.isFinite(Date.parse(story.publishedAt)) ? new Date(story.publishedAt).toISOString():"");
}
export function markSignificantArticleEdit<T extends NewsPost>(previous: NewsPost, next: T, now = new Date()): T {
  // Do not accept client-supplied timestamps or alter original publication date.
  const result={...next,publishedAt:previous.publishedAt};
  delete result.modifiedAt;
  const existing=articleDateModified(previous);
  if(hasSignificantArticleEdit(previous,result)){
    const date=Math.max(now.getTime(),Date.parse(previous.publishedAt)||0,existing?Date.parse(existing):0);
    if(Number.isFinite(date))result.modifiedAt=new Date(date).toISOString();
  } else if(existing)result.modifiedAt=existing;
  return result;
}
