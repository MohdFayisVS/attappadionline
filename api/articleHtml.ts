import type { NewsPost } from "../src/types.js";
import { articleShareUrl, type ArticleLanguage } from "../src/utils/articleLinks.js";
import { articleCaptionParts, articleContent, articleDate, articleLanguages, languageLabel, storyLabels } from "../src/utils/articleContent.js";

import { articleDateModified } from "../src/utils/articleFreshness.js";
import { articleCategoryBadge, articleTopic, breakingHeadlineColor } from "../src/utils/articleTopics.js";

export const origin = "https://www.attappadionline.in";

export function stripDefaultSeo(template: string) {
  return template.replace(/<(?:meta|link)\b[^>]*\bdata-site-default\b[^>]*>/gi, "").replace(/<script\b[^>]*\bdata-site-default\b[^>]*>[\s\S]*?<\/script>/gi, "");
}
const locale = { ml: "ml_IN", en: "en_IN", ta: "ta_IN" };
export const escapeHtml = (value: string) => value.replace(/[&<>"']/g, char => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
})[char]!);
export const safeJson = (value: unknown) => JSON.stringify(value).replace(/</g, "\\u003c");
const dataImage = /^data:(image\/(?:jpeg|png|webp|gif));base64,([a-z0-9+/]+={0,2})$/i;

export function articleImageBytes(value: string | undefined) {
  if (!value || value.length > 6_000_000) return null;
  const match = dataImage.exec(value);
  if (!match) return null;
  const data = Buffer.from(match[2], "base64");
  // Older uploads occasionally declared JPEG even when the bytes were PNG/WebP.
  // Detect only supported raster signatures; never send disguised markup.
  const mime = data.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff])) ? "image/jpeg"
    : data.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) ? "image/png"
    : data.subarray(0, 4).toString("ascii") === "RIFF" && data.subarray(8, 12).toString("ascii") === "WEBP" ? "image/webp"
    : ["GIF87a", "GIF89a"].includes(data.subarray(0, 6).toString("ascii")) ? "image/gif"
    : null;
  return mime ? { mime, data } : null;
}

export function articleImageUrl(story: NewsPost): string {
  const src = story.image || "";
  if (src.startsWith("data:")) return `/news/image/${encodeURIComponent(story.id)}`;
  if (!src || src.startsWith("//")) return "";
  try {
    const url = new URL(src, origin);
    return url.protocol === "https:" && !url.username && !url.password ? url.href : "";
  } catch {
    return "";
  }
}

// Public feeds contain URLs, never large base64 image strings. The editor still
// receives the original stored image so changes cannot overwrite it with its own URL.
export function publicNewsFeedItem<T extends NewsPost>(story: T): T {
  return typeof story.image === "string" && story.image.startsWith("data:")
    ? { ...story, image: articleImageUrl(story) } : story;
}

export function articleHtml(template: string, story: NewsPost, lang: ArticleLanguage) {
  const content = articleContent(story, lang);
  const { title } = content;
  const modified = articleDateModified(story);
  const updatedLabel={ml:"Updated",en:"Updated",ta:"Updated"}[lang];
  const badge = articleCategoryBadge(story, true);
  const uri = articleShareUrl(origin, story.id, lang);
  const image = articleImageUrl(story);
  const imageAbsolute = image ? new URL(image, origin).href : "";
  const body = !image && content.caption ? content.body + "\n\n" + content.caption : content.body;
  const caption = articleCaptionParts(content.caption).map(part => part.href ? `<a href="${escapeHtml(part.href)}" class="underline">${escapeHtml(part.text)}</a>` : escapeHtml(part.text)).join("");
  const desc = Array.from(body.trim().replace(/\s+/g, " ")).slice(0, 180).join("");
  const e = escapeHtml;
  const tags = [
    `<link rel="canonical" href="${e(uri)}">`,
    ...articleLanguages.filter(language => language === "en" ||
      (language === "ml" ? story.titleMl && story.contentMl : story.titleTa && story.contentTa))
      .map(language => `<link rel="alternate" hreflang="${language}" href="${e(articleShareUrl(origin, story.id, language))}">`),
    `<meta name="description" content="${e(desc)}">`,
    `<meta property="og:type" content="article">`,
    `<meta property="og:site_name" content="Attappadi Online">`,
    `<meta property="og:locale" content="${locale[lang]}">`,
    `<meta property="og:url" content="${e(uri)}">`,
    `<meta property="og:title" content="${e(title)}">`,
    `<meta property="og:description" content="${e(desc)}">`,
    `<meta property="article:published_time" content="${e(story.publishedAt)}">`,
    ...(modified?[`<meta property="article:modified_time" content="${e(modified)}">`]:[]),
    `<meta name="twitter:card" content="${"summary_large_image"}">`,
    `<meta property="og:image" content="${e(imageAbsolute || origin + "/social-preview.jpg")}">`,
    `<meta property="og:image:alt" content="${e(image ? title : "Attappadi Online")}">`,
    `<script type="application/ld+json">${safeJson({
      "@context": "https://schema.org", "@type": "NewsArticle", mainEntityOfPage: uri, headline: title,
      description: desc, datePublished: story.publishedAt, ...(modified?{dateModified:modified}:{}), inLanguage: lang,
      author: { "@type": "Organization", name: "Attappadi Online", url: origin + "/about/en" },
      publisher: { "@type": "Organization", name: "Attappadi Online", url: origin, logo: { "@type": "ImageObject", url: origin + "/attappadi-mark.svg" } },
      ...(image ? { image: [imageAbsolute] } : {}),
    })}</script>`,
  ].join("\n    ");
  const font = lang === "ml" ? "font-anek-malayalam" : lang === "ta" ? "font-anek-tamil" : "font-anek-english";
  const copy = storyLabels[lang];
  const sourceArticle = `<div class="min-h-screen bg-[#fcfcfb] text-slate-900 ${font}">
    <header class="border-b-4 border-[#94d900] bg-[#202020] px-4 py-4 text-white">
      <div class="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4">
        <a href="/" lang="en" class="ao-brand-wordmark text-xl font-bold">attappadi <span class="text-[#b4ed23]">online</span></a>
        <nav aria-label="Article language" class="flex gap-3">${articleLanguages.map(language => `<a lang="${language}" href="${e(new URL(articleShareUrl(origin, story.id, language)).pathname)}">${languageLabel[language]}</a>`).join("")}</nav>
      </div>
    </header>
    <main class="mx-auto w-full max-w-[52rem] px-4 pb-12 pt-5 sm:px-8">
      <a href="/" class="mb-6 inline-flex text-sm font-bold text-[#3a3a3a]">← ${copy.back}</a>
      <article>
        ${badge ? `<div class="mb-2"><span lang="en" data-category="${badge.key}" class="ao-category-badge ao-fixed-ui" style="color:${badge.style.color};background-color:${badge.style.backgroundColor};border-color:${badge.style.borderColor}">${e(badge.label)}</span></div>` : ""}
        <h1 class="break-words text-3xl font-extrabold leading-tight text-[#202020] sm:text-5xl"${breakingHeadlineColor(story) ? ` style="color:${breakingHeadlineColor(story)}"` : ""}>${e(title)}</h1>
        <p class="mt-3 text-sm text-slate-600">Attappadi Online · <time datetime="${e(story.publishedAt)}">${e(articleDate(story.publishedAt, lang))}</time>${modified?` · <span lang="en">${updatedLabel}</span> <time datetime="${e(modified)}">${e(articleDate(modified,lang))}</time>`:""}</p>
        ${image ? `<figure class="my-5"><img class="block h-auto w-full rounded-lg" src="${e(image)}" alt="${e(title)}" width="1000" height="562" fetchpriority="high" referrerpolicy="no-referrer">${caption ? `<figcaption class="mt-2 break-words text-xs leading-relaxed text-slate-600">${caption}</figcaption>` : ""}</figure>` : ""}
        <div class="mt-5 max-w-[68ch] space-y-4 break-words text-[1.1rem] leading-[1.8] sm:text-xl">
          ${body.split(/\r?\n\s*\r?\n/).map(part => `<p class="whitespace-pre-line">${e(part)}</p>`).join("")}
        </div>
      </article>
    </main>
  </div>`;
  // Only public editorial fields are embedded; never serialize the entire Firestore record.
  const topic = articleTopic(story);
  const seed: NewsPost = {
    id: story.id, titleEn: story.titleEn, titleMl: story.titleMl, titleTa: story.titleTa,
    contentEn: story.contentEn, contentMl: story.contentMl, contentTa: story.contentTa,
    category: story.category, regions: story.regions, image, publishedAt: story.publishedAt,
    views: story.views,
    ...(modified?{modifiedAt:modified}:{}),
    ...(topic || story.topic === "" ? { topic } : {}),
  };
  return stripDefaultSeo(template).replace('<html lang="en">', `<html lang="${lang}">`)
    .replace("<title>Attappadi Online</title>", () => `<title>${e(title)} | Attappadi Online</title>\n    ${tags}`)
    .replace('<div id="root"></div>', () => `<div id="root">${sourceArticle}</div>\n    <script type="application/json" id="article-bootstrap">${safeJson(seed)}</script>`);
}

export function missingArticleHtml(template: string, lang: ArticleLanguage, unavailable = false) {
  const labels = storyLabels[lang];
  const heading = unavailable ? labels.unavailable : labels.missing;
  return stripDefaultSeo(template).replace('<html lang="en">', `<html lang="${lang}">`)
    .replace("<title>Attappadi Online</title>", `<title>${heading} | Attappadi Online</title><meta name="robots" content="noindex">`)
    .replace('<div id="root"></div>', `<div id="root"><main class="mx-auto max-w-3xl p-6"><h1 class="text-2xl font-bold">${heading}</h1><a href="/" class="underline">${labels.back}</a></main></div>`);
}
