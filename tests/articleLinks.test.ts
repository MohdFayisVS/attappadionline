import assert from "node:assert/strict";
import test from "node:test";
import { articleHash, articleIdFromHash, findLinkedArticle } from "../src/utils/articleLinks.ts";

test("shared story hashes accept the exact article ID without changing other routes", () => {
  assert.equal(articleIdFromHash("#article-news_1796558592913"), "news_1796558592913");
  assert.equal(articleIdFromHash("#admin-portal-attappadi"), null);
  assert.equal(articleIdFromHash("#main-content"), null);
  assert.equal(articleIdFromHash("#article-"), null);
  assert.equal(articleIdFromHash("#article-%Q"), null);
  assert.equal(articleIdFromHash(articleHash("ID/2026")), "ID/2026");
});

test("shared historical articles resolve against the full feed after it loads", () => {
  const id = articleIdFromHash("#article-news_1796558592913")!;
  const today = { id: "news_1796817615940", publishedAt: "2026-12-09" };
  const older = { id, publishedAt: "2026-12-06" };
  assert.equal(findLinkedArticle([], id), null);
  assert.equal(findLinkedArticle([today], id), null);
  assert.equal(findLinkedArticle([today, older], id), older);
});

test("new story links preserve the chosen reading language without a fragment", async () => {
  const { articleShareUrl, articleLocation, withoutArticleLink } = await import("../src/utils/articleLinks.ts");
  for (const lang of ["ml", "en", "ta"] as const) {
    const href = articleShareUrl("https://www.attappadionline.in", "news_1796558592913", lang);
    assert.equal(href, "https://www.attappadionline.in/news/" + lang + "/news_1796558592913");
    assert.deepEqual(articleLocation(new URL(href)), {id:"news_1796558592913",language:lang});
    assert.equal(withoutArticleLink(href), "https://www.attappadionline.in/");
  }
});

test("older story links remain readable and invalid language codes are ignored", async () => {
  const { articleLocation, withoutArticleLink } = await import("../src/utils/articleLinks.ts");
  const origin = "https://attappadionline.in";
  for (const path of ["/#article-news_1796558592913", "/?activeSection=news&id=news_1796558592913", "/?article=news_1796558592913&lang=zz"]) {
    const url = new URL(path, origin);
    assert.deepEqual(articleLocation(url), {id:"news_1796558592913",language:null});
    assert.equal(withoutArticleLink(url.href), origin + "/");
  }
  assert.equal(articleLocation(new URL("/?lang=en", origin)), null);
  assert.equal(articleLocation(new URL("/?article=news_1796558592913#admin-portal-attappadi", origin)), null);
});

test("legacy language-specific links and story anchors keep their meaning", async () => {
  const { articleLocation } = await import("../src/utils/articleLinks.ts");
  const origin = "https://attappadionline.in";
  assert.deepEqual(articleLocation(new URL("/?article=news_1796558592913&lang=ta", origin)), {id:"news_1796558592913",language:"ta"});
  assert.deepEqual(articleLocation(new URL("/news/ml/news_1796558592913#article-heading", origin)), {id:"news_1796558592913",language:"ml"});
});

test("older homepage links resolve from the recent feed without loading the archive", () => {
  const today = { id: "today", title: "Today’s story" };
  const older = { id: "older", title: "Older story" };
  assert.equal(findLinkedArticle([today], older.id, [today, older]), older);
  assert.equal(findLinkedArticle([today], today.id, [{ ...today, title: "Cached headline" }, older]), today);
  assert.equal(findLinkedArticle([today], "missing", [older]), null);
});
