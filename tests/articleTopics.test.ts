import assert from "node:assert/strict";
import test from "node:test";
import { articleCardLabel, articleCategoryLabel, articleTopic, isArticleTopic } from "../src/utils/articleTopics";

test("crime and law are distinct editorial topics in all three languages", () => {
  const story = { id: "some_story", category: "latest" as const };
  for (const [lang, crime, law] of [
    ["en", "Crime", "Law"], ["ml", "കുറ്റകൃത്യം", "നിയമം"], ["ta", "குற்றம்", "சட்டம்"],
  ] as const) {
    assert.equal(articleCardLabel({ ...story, topic: "crime" }, lang), crime);
    assert.equal(articleCategoryLabel({ ...story, topic: "law" }, lang), law);
  }
  assert.equal(isArticleTopic("police"), false);
  assert.equal(isArticleTopic("crime"), true);
  assert.equal(isArticleTopic("law"), true);
});

test("old stored and archived topics continue to resolve under Crime", () => {
  assert.equal(articleTopic({ id: "some_story", topic: "police" }), "crime");
  assert.equal(articleTopic({ id: "news_1796491845081" }), "crime");
  assert.equal(articleTopic({ id: "news_1796491845081", topic: "law" }), "law");
});
