import assert from "node:assert/strict";
import test from "node:test";
import { articleCardLabel, articleCategoryLabel, articleCategoryBadge, articleCategoryPalettes, articleTopic, articleTopics, isArticleTopic } from "../src/utils/articleTopics";

test("crime and law are distinct editorial topics in all three languages", () => {
  const story = { id: "some_story", category: "latest" as const };
  for (const lang of ["en", "ml", "ta"] as const) {
    assert.equal(articleCardLabel({ ...story, topic: "crime" }, lang), "Crime");
    assert.equal(articleCategoryLabel({ ...story, topic: "law" }, lang), "Law");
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

test("every topic has a readable, unique English badge and palette", () => {
  const colors = new Set<string>();
  const lum = (hex: string) => {
    const channels = hex.slice(1).match(/../g)!.map(x => parseInt(x, 16) / 255)
      .map(x => x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4);
    return channels[0] * .2126 + channels[1] * .7152 + channels[2] * .0722;
  };
  for (const [topic, label] of Object.entries(articleTopics)) {
    for (const lang of ["en", "ml", "ta"] as const) {
      assert.equal(articleCardLabel({ id: "fresh", category: "latest", topic }, lang), label.en);
    }
  }
  for (const { color, backgroundColor } of Object.values(articleCategoryPalettes)) {
    assert(!colors.has(color));
    colors.add(color);
    const bg = lum(backgroundColor === "transparent" ? "#ffffff" : backgroundColor);
    const fg = lum(color);
    assert((Math.max(bg, fg) + .05) / (Math.min(bg, fg) + .05) >= 4.5);
  }
});

test("breaking is red regardless of topic, and unclassified archive stories have no Latest badge", () => {
  const story = { id: "fresh", topic: "wildlife", category: "breaking" as const };
  assert.equal(articleCategoryBadge(story)?.key, "breaking");
  assert.equal(articleCardLabel(story, "ml"), "Breaking News");
  assert.equal(articleTopic(story), "wildlife");
  assert.equal(articleCardLabel({ id: "fresh", category: "latest" }, "ta"), "");
  assert.equal(articleCategoryLabel({ id: "fresh", category: "latest" }, "ta"), "News");
});


test("ordinary category labels have no container and only breaking uses solid red", () => {
  for (const [key, palette] of Object.entries(articleCategoryPalettes)) {
    assert.equal(palette.backgroundColor, key === "breaking" ? "#b91c1c" : "transparent");
    assert.equal(palette.borderColor, key === "breaking" ? "#b91c1c" : "transparent");
  }
  assert.equal(articleCategoryPalettes.breaking.color, "#ffffff");
});
