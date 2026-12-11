import type { NewsPost } from "../src/types.js";
import { articleShareUrl, type ArticleLanguage } from "../src/utils/articleLinks.js";
import { articleContent, articleDate, articleLanguages, languageLabel, storyLabels } from "../src/utils/articleContent.js";

import { articleCategoryLabel, isArticleTopic } from "../src/utils/articleTopics.js";

const origin = "https://www.attappadionline.in";
const locale = { ml: "ml_IN", en: "en_IN", ta: "ta_IN" };
const escapeHtml = (value: string) => value.replace(/[&<>"']/g, char => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
})[char]!);
const safeJson = (value: unknown) => JSON.stringify(value).replace(/</g, "\\u003c");
const dataImage = /^data:(image\/(?:jpeg|png|webp|gif));base64,([a-z0-9+/]+={0,2})$/i;

export function articleImageBytes(value: string | undefined) {
  if (!value || value.length > 6_000_000) return null;
  const match = dataImage.exec(value);
  return match ? { mime: match[1].toLowerCase(), data: Buffer.from(match[2], "base64") } : null;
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

export function articleHtml(template: string, story: NewsPost, lang: ArticleLanguage) {
  const { title, body } = articleContent(story, lang);
  const categoryLabel = articleCategoryLabel(story, lang);
  const uri = articleShareUrl(origin, story.id, lang);
  const image = articleImageUrl(story);
  const imageAbsolute = image ? new URL(image, origin).href : "";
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
    `<meta name="twitter:card" content="${image ? "summary_large_image" : "summary"}">`,
    ...(image ? [`<meta property="og:image" content="${e(imageAbsolute)}">`] : []),
    `<script type="application/ld+json">${safeJson({
      "@context": "https://schema.org", "@type": "NewsArticle", mainEntityOfPage: uri, headline: title,
      description: desc, datePublished: story.publishedAt, inLanguage: lang,
      publisher: { "@type": "Organization", name: "Attappadi Online", url: origin },
      ...(image ? { image: [imageAbsolute] } : {}),
    })}</script>`,
  ].join("\n    ");
  const font = lang === "ml" ? "font-anek-malayalam" : lang === "ta" ? "font-anek-tamil" : "font-anek-english";
  const copy = storyLabels[lang];
  const sourceArticle = `<div class="min-h-screen bg-[#fcfcfb] text-slate-900 ${font}">
    <header class="border-b-4 border-[#94d900] bg-[#052962] px-4 py-4 text-white">
      <div class="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4">
        <a href="/" lang="en" class="ao-brand-wordmark text-xl font-bold">attappadi <span class="text-[#b4ed23]">online</span></a>
        <nav aria-label="Article language" class="flex gap-3">${articleLanguages.map(language => `<a lang="${language}" href="${e(new URL(articleShareUrl(origin, story.id, language)).pathname)}">${languageLabel[language]}</a>`).join("")}</nav>
      </div>
    </header>
    <main class="mx-auto w-full max-w-[52rem] px-4 pb-12 pt-5 sm:px-8">
      <a href="/" class="mb-6 inline-flex text-sm font-bold text-[#005689]">← ${copy.back}</a>
      <article>
        ${categoryLabel ? `<p class="mb-2 text-sm font-bold text-[#b51820]">${e(categoryLabel)}</p>` : ""}
        <h1 class="break-words text-3xl font-extrabold leading-tight text-[#052962] sm:text-5xl">${e(title)}</h1>
        <p class="mt-3 text-sm text-slate-600">Attappadi Online · <time datetime="${e(story.publishedAt)}">${e(articleDate(story.publishedAt, lang))}</time></p>
        ${image ? `<img class="my-5 block h-auto w-full rounded-lg" src="${e(image)}" alt="${e(title)}" width="1000" height="562" fetchpriority="high" referrerpolicy="no-referrer">` : ""}
        <div class="mt-5 max-w-[68ch] space-y-4 break-words text-[1.1rem] leading-[1.8] sm:text-xl">
          ${body.split(/\r?\n\s*\r?\n/).map(part => `<p class="whitespace-pre-line">${e(part)}</p>`).join("")}
        </div>
      </article>
    </main>
  </div>`;
  // Only public editorial fields are embedded; never serialize the entire Firestore record.
  const seed: NewsPost = {
    id: story.id, titleEn: story.titleEn, titleMl: story.titleMl, titleTa: story.titleTa,
    contentEn: story.contentEn, contentMl: story.contentMl, contentTa: story.contentTa,
    category: story.category, regions: story.regions, image, publishedAt: story.publishedAt,
    views: story.views,
    ...(isArticleTopic(story.topic) || story.topic === "" ? { topic: story.topic } : {}),
  };
  return template.replace('<html lang="en">', `<html lang="${lang}">`)
    .replace("<title>Attappadi Online</title>", () => `<title>${e(title)} | Attappadi Online</title>\n    ${tags}`)
    .replace('<div id="root"></div>', () => `<div id="root">${sourceArticle}</div>\n    <script type="application/json" id="article-bootstrap">${safeJson(seed)}</script>`);
}

export function missingArticleHtml(template: string, lang: ArticleLanguage, unavailable = false) {
  const labels = storyLabels[lang];
  const heading = unavailable ? labels.unavailable : labels.missing;
  return template.replace('<html lang="en">', `<html lang="${lang}">`)
    .replace("<title>Attappadi Online</title>", `<title>${heading} | Attappadi Online</title><meta name="robots" content="noindex">`)
    .replace('<div id="root"></div>', `<div id="root"><main class="mx-auto max-w-3xl p-6"><h1 class="text-2xl font-bold">${heading}</h1><a href="/" class="underline">${labels.back}</a></main></div>`);
}
