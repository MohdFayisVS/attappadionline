import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { articleHtml, articleImageBytes, articleImageUrl, missingArticleHtml } from "../api/articleHtml.ts";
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
