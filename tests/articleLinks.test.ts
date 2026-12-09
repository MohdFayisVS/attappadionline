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
