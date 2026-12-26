import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import LatestNews from "../src/components/LatestNews.tsx";
import { newsDay, olderHomepageNews } from "../src/utils/newsDay.ts";
import type { NewsPost } from "../src/types";

const base = {category: "latest" as const, regions: ["agali"], contentEn: "Body", contentMl: "", contentTa: "", views: 0, image: "/favicon.ico"};
const today: NewsPost = {...base, id: "today", publishedAt: "2026-12-08T18:30:00Z", titleEn: "Today’s example", titleMl: "ഇന്നത്തെ വാർത്ത", titleTa: "இன்றைய செய்தி"};
const past: NewsPost = {...base, id: "past", publishedAt: "2026-12-08T18:29:59Z", titleEn: "Older example", titleMl: "പഴയ വാർത്ത", titleTa: "பழைய செய்தி"};
const day = newsDay(new Date("2026-12-09T11:00:00Z"));

test("all three language views show today's story and retain older stories in the archive", () => {
  for (const [lang, key] of [["en", "titleEn"], ["ml", "titleMl"], ["ta", "titleTa"]] as const) {
    function markup(news: NewsPost[], todayOnly: boolean) {
      return renderToStaticMarkup(React.createElement(LatestNews, {
        news, lang, today: day, todayOnly, activeRegion: "all",
        onRegionChange() {}, onPostSelect() {},
      }));
    }
    const fresh = markup([today, past], true);
    const archive = markup([today, past], false);
    assert(fresh.includes(today[key] ?? ""));
    assert(!fresh.includes(past[key] ?? ""));
    assert(archive.includes(today[key] ?? ""));
    assert(archive.includes(past[key] ?? ""));
    assert(!markup([past], true).includes("<article"));
  }
});

test("Daily Updates is a clickable, localized bullet list of today's stories only", () => {
  const later = {...today, id: "later", publishedAt: "2026-12-09T10:00:00Z", category: "breaking" as const, titleTa: "பிந்தைய செய்தி"};
  const markup = renderToStaticMarkup(React.createElement(LatestNews, {
    news: [today, past, later], lang: "ta", today: day, initialTab: "updates",
    activeRegion: "all", onRegionChange() {}, onPostSelect() {},
  }));
  assert.match(markup, /<ul[^>]+இன்றைய செய்தித் தலைப்புகள்/);
  assert.equal((markup.match(/<li\b/g) ?? []).length, 2);
  assert.match(markup, /<a href="\/news\/ta\/later"[^>]*>பிந்தைய செய்தி<\/a>/);
  assert(markup.indexOf("பிந்தைய செய்தி") < markup.indexOf("இன்றைய செய்தி</a>"));
  assert(!markup.includes(past.titleTa!));
  assert(!markup.includes("<article"));
});

test("archive rows show the English topic outside the image, not the internal latest marker", () => {
  const markup = renderToStaticMarkup(React.createElement(LatestNews, {
    news: [{ ...past, topic: "jobs" }, today], lang: "ml", today: day, tab: "all", activeRegion: "all",
    onRegionChange() {}, onPostSelect() {},
  }));
  assert.match(markup, /<span[^>]*lang="en"[^>]*data-category="jobs"[^>]*>Jobs<\/span>/);
  assert.doesNotMatch(markup, />latest<\//i);
});

test("an unfinished request does not pretend there are no stories", () => {
  const markup = renderToStaticMarkup(React.createElement(LatestNews, {
    news: [], lang: "en", today: day, tab: "latest", loading: true, activeRegion: "all",
    onRegionChange() {}, onPostSelect() {},
  }));
  assert.match(markup, /Loading news/);
  assert.doesNotMatch(markup, /No stories published/);
});

test("the feed has one labelled region picker and saved stories do not show it", () => {
  const props = { news: [today, { ...past, regions: ["mukkali"] }], lang: "en" as const, today: day, activeRegion: "mukkali", onPostSelect() {} };
  const filtered = renderToStaticMarkup(React.createElement(LatestNews, { ...props, onRegionChange() {} }));
  assert.equal((filtered.match(/<select\b/g) ?? []).length, 1);
  assert.match(filtered, /Region<\/span><select/);
  assert.match(filtered, /value="mukkali" selected="">Mukkali/);
  assert(filtered.includes(past.titleEn));
  assert(!filtered.includes(today.titleEn));
  const saved = renderToStaticMarkup(React.createElement(LatestNews, { ...props, activeRegion: "all" }));
  assert.doesNotMatch(saved, /<select\b/);
});

test("only the archive renders compact thumbnail-and-headline rows", () => {
  const props = { news: [today, past], lang: "ta" as const, today: day, activeRegion: "all", onPostSelect() {}, onToggleBookmark() {}, onDownloadCard() {}, bookmarks: ["past"] };
  const archive = renderToStaticMarkup(React.createElement(LatestNews, { ...props, tab: "all" }));
  assert.equal((archive.match(/<li class="ao-news-archive-row/g) ?? []).length, 2);
  assert.match(archive, /<a href="\/news\/ta\/past"[^>]*>.*?<img[^>]*src="\/favicon.ico"[^>]*>.*?<h4[^>]*>பழைய செய்தி<\/h4>.*?<\/a><div[^>]*><button[^>]+aria-pressed="true"/);
  assert.doesNotMatch(archive, />Body<|line-clamp-3/);
  for (const tab of ["latest", "updates", "breaking", undefined] as const) {
    const markup = renderToStaticMarkup(React.createElement(LatestNews, { ...props, tab }));
    assert.doesNotMatch(markup, /ao-news-archive-row/);
    if (tab === "latest" || !tab) assert.match(markup, /<article[^>]*ao-news-card/);
  }
  const saved = renderToStaticMarkup(React.createElement(LatestNews, { ...props, activeRegion: "mukkali", tab: "all" }));
  assert.doesNotMatch(saved, /ao-news-archive-row/);
  assert.match(saved, /இந்தப் பகுதிக்குக் காட்ட செய்திகள் இல்லை/);
});

test("All Sections sorts by publication time newest first and puts Category after Region", () => {
  const latest = { ...today, id: "later", titleEn: "Newer than today", publishedAt: "2026-12-08T19:00:00Z", topic: "community" };
  const malformed = { ...past, id: "unknown", titleEn: "Unknown date", publishedAt: "" };
  const markup = renderToStaticMarkup(React.createElement(LatestNews, {
    news: [malformed, past, latest, today], lang: "en", today: day, tab: "all", activeRegion: "all",
    onRegionChange() {}, onPostSelect() {},
  }));
  assert(markup.indexOf("/news/en/later") < markup.indexOf("/news/en/today"));
  assert(markup.indexOf("/news/en/today") < markup.indexOf("/news/en/past"));
  assert(markup.indexOf("/news/en/past") < markup.indexOf("/news/en/unknown"));
  assert.match(markup, /Region<\/span><select.*Category<\/span><select aria-label="Category"/);
  assert.match(markup, /<option value="community">Local news<\/option>/);
  assert.match(markup, /<option value="crime">Crime<\/option>/);
});

test("Category options and archive topics stay English in each reading language", () => {
  for (const [lang, label] of [["en", "Jobs"], ["ml", "Jobs"], ["ta", "Jobs"]] as const) {
    const markup = renderToStaticMarkup(React.createElement(LatestNews, {
      news: [{ ...past, topic: "jobs" }], lang, today: day, tab: "all", activeRegion: "all",
      onRegionChange() {}, onPostSelect() {},
    }));
    assert.match(markup, /<select aria-label="Category" lang="en"[^>]*>.*?<option value="all" selected="">All categories<\/option>.*?<option value="jobs">Jobs<\/option>/);
    assert.match(markup, new RegExp('<span[^>]*>' + label + '</span><time'));
  }
});

test("the homepage shows separate current and older cards in all three languages without duplicate archive controls", () => {
  for (const [lang, key] of [["en", "titleEn"], ["ml", "titleMl"], ["ta", "titleTa"]] as const) {
    const props = { news: [today, past], lang, today: day, activeRegion: "all", onPostSelect() {}, showControls: false };
    const current = renderToStaticMarkup(React.createElement(LatestNews, { ...props, tab: "latest", todayOnly: true }));
    const older = olderHomepageNews(props.news, new Date("2026-12-09T11:00:00Z"));
    const recent = renderToStaticMarkup(React.createElement(LatestNews, { ...props, news: older, tab: "all", compactGrid: true }));
    assert.match(current, /ao-news-card/);
    assert(current.includes(today[key]!));
    assert(!current.includes(past[key]!));
    assert(!recent.includes(today[key]!));
    assert(recent.includes(past[key]!));
    assert.doesNotMatch(current + recent, /Search news|All Sections|Daily Updates|<select/);
  }
});

test("the full archive has no homepage tabs and does not stop at ten results", () => {
  const news = Array.from({length: 12}, (_, index) => ({
    ...past, id: "archive-" + index, titleEn: "Archive story " + index,
    category: (["latest", "breaking", "updates"] as const)[index % 3],
    publishedAt: new Date(Date.parse(past.publishedAt) - index * 1000).toISOString(),
  }));
  const markup = renderToStaticMarkup(React.createElement(LatestNews, {
    news, lang: "en", today: day, tab: "all", showTabs: false, activeRegion: "all",
    onRegionChange() {}, onPostSelect() {},
  }));
  assert.equal((markup.match(/<li class="ao-news-archive-row/g) ?? []).length, 12);
  assert(markup.indexOf("/news/en/archive-0") < markup.indexOf("/news/en/archive-11"));
  assert.doesNotMatch(markup, />Latest News<|>Daily Updates<|>Breaking<|>All Sections</);
  assert.match(markup, /Region<\/span><select.*Category<\/span><select/);
});


test("homepage and archive use identical colour-coded English category badges", () => {
  const stories: NewsPost[] = [
    {...today, id: "wild", topic: "wildlife"},
    {...today, id: "crime", topic: "crime"},
    {...today, id: "breaking", topic: "health", category: "breaking"},
  ];
  for (const lang of ["en", "ml", "ta"] as const) {
    for (const tab of ["all", "latest"] as const) {
      const html = renderToStaticMarkup(React.createElement(LatestNews, {
        news: stories, lang, today: day, tab, activeRegion: "all",
        onPostSelect() {}, showControls: false,
      }));
      for (const [key, label, color] of [["wildlife","Wildlife","#166534"], ["crime","Crime","#9f1239"], ["breaking","Breaking News","#ffffff"]]) {
        assert.match(html, new RegExp('lang="en" data-category="' + key + '"[^>]*color:' + color + '[^>]*background-color:' + (key === "breaking" ? "#b91c1c" : "transparent") + '[^>]*>' + label + '</span>'));
      }
    }
  }
});
