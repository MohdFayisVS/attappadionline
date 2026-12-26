import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { articleHtml, articleImageBytes, articleImageUrl, missingArticleHtml, publicNewsFeedItem } from "../api/articleHtml.ts";
import type { NewsPost } from "../src/types";

const template = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const story: NewsPost = {
  id: "news_123", titleEn: "English headline", titleMl: "മലയാളം തലക്കെട്ട്", titleTa: "தமிழ் தலைப்பு",
  contentEn: "English body", contentMl: "മലയാളം വാർത്ത", contentTa: "தமிழ் செய்தி",
  category: "latest", regions: ["agali"], image: "data:image/jpeg;base64,/9j/",
  publishedAt: "2026-12-09T00:00:00Z", views: 0,
};
test("direct pages contain localized SEO metadata, the article body, and an HTTP image URL before JS", () => {
  for (const [lang, title, body] of [["en", story.titleEn, story.contentEn], ["ml", story.titleMl, story.contentMl], ["ta", story.titleTa, story.contentTa]] as const) {
    const html = articleHtml(template, story, lang);
    assert(html.includes(`<html lang="${lang}">`));
    assert(html.includes(`<link rel="canonical" href="https://www.attappadionline.in/news/${lang}/news_123">`));
    assert(html.includes(`<meta property="og:title" content="${title}">`));
    assert.match(html, /og:image" content="https:\/\/www.attappadionline.in\/news\/image\/news_123"/);
    assert.match(html, /"@type":"NewsArticle"/);
    assert(html.slice(html.indexOf("<article>"), html.indexOf("</article>")).includes(body!));
    assert(!html.includes("data:image"));
  }
});
test("story HTML cannot interpret editorial text as page markup or a script", () => {
  const malicious = "</script><script>alert('x')</script>$&";
  const html = articleHtml(template, {...story, titleEn: malicious, contentEn: malicious, image: "javascript:alert(1)"}, "en");
  assert(!html.includes(malicious));
  assert(!html.includes("<script>alert"));
  const seed = html.match(/id="article-bootstrap">([^<]*)<\/script>/)?.[1];
  assert.equal(JSON.parse(seed!).titleEn, malicious);
  assert.equal(articleImageUrl({...story, image:"//example.com/image.jpg"}), "");
  assert.equal(articleImageUrl({...story, image:"/favicon.svg"}), "https://www.attappadionline.in/favicon.svg");
});
test("only known raster data images are served and missing articles are not indexed", () => {
  assert.equal(articleImageBytes(story.image)?.mime, "image/jpeg");
  assert.equal(articleImageBytes("data:image/svg+xml;base64,PHN2Zz4="), null);
  assert.equal(articleImageBytes("data:text/html;base64,PHN2Zz4="), null);
  assert.match(missingArticleHtml(template, "ta"), /name="robots" content="noindex"/);
});

test("article kickers show the English editorial topic in each language instead of a generic label", () => {
  const job = { ...story, id: "news_1796925952099" };
  for (const [lang, label] of [["ml", "Jobs"], ["en", "Jobs"], ["ta", "Jobs"]] as const) {
    const html = articleHtml(template, job, lang);
    assert(html.includes(`>${label}</span>`));
    assert.match(html, /lang="en" data-category="jobs"[^>]*color:#1e40af/);
    assert(!html.includes("പ്രാദേശിക വാർത്ത"));
  }
  const updated = articleHtml(template, { ...job, topic: "education" }, "en");
  assert(updated.includes(">Education</span>"));
  assert(updated.includes('"topic":"education"'));
  const cleared = articleHtml(template, { ...job, topic: "" }, "en");
  assert(cleared.includes(">News</span>"));
  assert(cleared.includes('"topic":""'));
  const invalid = articleHtml(template, { ...story, topic: "__proto__", category: "breaking" }, "en");
  assert(invalid.includes(">Breaking News</span>"));
  assert(!invalid.includes('"topic"'));
});


test("public news feed separates embedded images without modifying editor data", () => {
  const result = publicNewsFeedItem(story);
  assert.equal(result.image, "/news/image/news_123");
  assert.deepEqual(result, { ...story, image: "/news/image/news_123" });
  assert.equal(story.image, "data:image/jpeg;base64,/9j/");
  const external = { ...story, image: "https://www.attappadionline.in/news-covers/news_123.webp" };
  assert.equal(publicNewsFeedItem(external), external);
});

test("legacy embedded image headers are corrected to the real raster type", () => {
  assert.equal(articleImageBytes("data:image/jpeg;base64,iVBORw0KGgo=")?.mime, "image/png");
  assert.equal(articleImageBytes("data:image/jpeg;base64,UklGRgAAAABXRUJQ")?.mime, "image/webp");
  assert.equal(articleImageBytes("data:image/jpeg;base64,PHNjcmlwdD4="), null);
});

test("explicit terminal photo credits are captions directly beneath the cover, not news copy", () => {
  const notes = [
    ["en", "File photograph (cropped and branded): Author / Wikimedia Commons https://creativecommons.org/licenses/by-sa/4.0/ — https://commons.wikimedia.org/wiki/File:Example.jpg"],
    ["ml", "ചിത്രം: പ്രതീകാത്മകം."],
    ["ta", "படம்: விளக்கப்படம்."],
  ] as const;
  for (const [lang, note] of notes) {
    const body = "First paragraph.\n\nFinal report paragraph.";
    const content = body + "\n\n" + note;
    const post = {...story, contentEn:content, contentMl:content, contentTa:content};
    const html = articleHtml(template, post, lang);
    const article = html.slice(html.indexOf("<article>"), html.indexOf("</article>"));
    assert.match(article, /<figure[\s\S]*?<img[\s\S]*?<figcaption[\s\S]*?<\/figcaption><\/figure>/);
    assert(article.indexOf("</figcaption>") < article.indexOf("First paragraph."));
    assert(article.indexOf("First paragraph.") < article.indexOf("Final report paragraph."));
    assert(!article.slice(article.indexOf("Final report paragraph.")).includes(note));
    assert(JSON.parse(html.match(/id="article-bootstrap">([^<]*)<\/script>/)![1]).contentEn.includes(note));
    if (lang === "en") assert.match(article, /href="https:\/\/creativecommons.org\/licenses\/by-sa\/4.0\/"/);
  }
  const regular = articleHtml(template,{...story, contentEn:"First paragraph.\n\nThe photo depicts a community meeting."},"en");
  assert(!regular.includes("<figcaption"));
  assert(regular.includes("The photo depicts a community meeting."));
});

test("breaking article headlines are red before hydration in all languages; regular news is unchanged", () => {
  for (const lang of ["ml", "en", "ta"] as const) {
    const breaking = articleHtml(template, {...story, category:"breaking"}, lang);
    assert.match(breaking, /<h1 class="break-words[^"]+" style="color:#b91c1c">/);
    assert.doesNotMatch(articleHtml(template, story, lang), /<h1[^>]+style="color:#b91c1c"/);
  }
});
