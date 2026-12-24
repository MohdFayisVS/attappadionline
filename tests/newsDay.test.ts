import assert from "node:assert/strict";
import test from "node:test";
import { isNewsOnDay, matchesNewsSection, newsDay, newsSectionForTab, olderHomepageNews } from "../src/utils/newsDay.ts";

const yesterday = { category: "latest", publishedAt: "2026-12-08T18:29:59.999Z" };
const today = { category: "latest", publishedAt: "2026-12-08T18:30:00.000Z" };
const tomorrow = { category: "updates", publishedAt: "2026-12-09T18:30:00.000Z" };
const evaluationDay = newsDay(new Date("2026-12-09T07:00:00Z"));

test("the Kerala calendar day rolls over at 18:30 UTC", () => {
  assert.equal(newsDay(new Date(yesterday.publishedAt)), "08/12/2026");
  assert.equal(evaluationDay, "09/12/2026");
  assert.equal(isNewsOnDay(today.publishedAt, evaluationDay), true);
  assert.equal(isNewsOnDay(tomorrow.publishedAt, evaluationDay), false);
  assert.equal(isNewsOnDay("not-a-date", evaluationDay), false);
});

test("the News archive preserves old articles but Latest News shows every story published today", () => {
  assert.equal(matchesNewsSection(yesterday, "all", evaluationDay), true);
  assert.equal(matchesNewsSection(yesterday, "latest", evaluationDay), false);
  assert.equal(matchesNewsSection(today, "latest", evaluationDay), true);
  assert.equal(matchesNewsSection({ ...today, category: "breaking" }, "latest", evaluationDay), true);
  assert.equal(matchesNewsSection({ ...today, category: "updates" }, "latest", evaluationDay), true);
});

test("the Latest Updates page restricts every tab to the Kerala calendar day", () => {
  assert.equal(matchesNewsSection(yesterday, "all", evaluationDay, true), false);
  assert.equal(matchesNewsSection(today, "all", evaluationDay, true), true);
  assert.equal(matchesNewsSection({ ...today, category: "breaking" }, "breaking", evaluationDay, true), true);
  assert.equal(matchesNewsSection(tomorrow, "updates", evaluationDay, true), false);
});

test("Daily Updates covers every category, but never includes a past day", () => {
  for (const category of ["latest", "breaking", "updates"]) {
    assert.equal(matchesNewsSection({...today, category}, "updates", evaluationDay), true);
    assert.equal(matchesNewsSection({...yesterday, category}, "updates", evaluationDay), false);
  }
});

test("Firestore date bounds preserve Kerala midnight with either ISO precision", async () => {
  const { newsDayBounds } = await import("../src/utils/newsDay.ts");
  const now = new Date("2026-12-09T18:30:00.001Z");
  const { from, until } = newsDayBounds(now);
  assert.equal(from, "2026-12-09T18:30:00");
  assert.equal(until, "2026-12-10T18:30:00");
  const inside = (time: string) => time >= from && time < until;
  assert.equal(inside("2026-12-09T18:29:59.999Z"), false);
  assert.equal(inside("2026-12-09T18:30:00Z"), true);
  assert.equal(inside("2026-12-09T18:30:00.000Z"), true);
  assert.equal(inside("2026-12-10T18:30:00Z"), false);
  assert.equal(inside("2026-12-10T18:30:00.000Z"), false);
});

test("All Sections opens the archive, and Latest and Daily Updates open today's edition", () => {
  assert.equal(newsSectionForTab("all"), "news");
  assert.equal(newsSectionForTab("breaking"), "news");
  assert.equal(newsSectionForTab("latest"), "latest-updates");
  assert.equal(newsSectionForTab("updates"), "latest-updates");
});


test("homepage older stories exclude the entire current Kerala day before applying ten-story limit", () => {
  const now = new Date("2026-12-09T07:00:00Z");
  const timestamp = Date.parse(today.publishedAt);
  const recent = Array.from({length: 12}, (_, index) => ({ id: "today-" + index, publishedAt: new Date(timestamp + index * 1000).toISOString() }));
  const older = Array.from({length: 12}, (_, index) => ({ id: "older-" + index, publishedAt: new Date(timestamp - (index + 1) * 1000).toISOString() }));
  const result = olderHomepageNews([...recent, ...older.reverse(), older[0], {id: "future", publishedAt: tomorrow.publishedAt}, {id: "invalid", publishedAt: "invalid"}], now);
  assert.deepEqual(result.map(story => story.id), Array.from({length: 10}, (_, index) => "older-" + index));
  assert.deepEqual(olderHomepageNews(recent, now), []);
  assert.equal(olderHomepageNews(recent, new Date("2026-12-09T18:30:00Z")).length, 10);
});
