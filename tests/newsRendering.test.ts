import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import LatestNews from "../src/components/LatestNews.tsx";
import { newsDay } from "../src/utils/newsDay.ts";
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
