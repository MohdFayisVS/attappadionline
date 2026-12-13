import assert from "node:assert/strict";
import test from "node:test";
import { archiveNews, archiveCategoryOptions } from "../src/utils/newsArchive";
import type { NewsPost } from "../src/types";

const story = (id: string, publishedAt: string, topic?: string) => ({ id, publishedAt, topic } as NewsPost);

test("archive categories honor current and legacy article topics, not internal sections", () => {
  const entries = [
    story("news_1796491845081", "2026-12-01T10:00:00Z"),
    story("community", "2026-12-04T10:00:00Z", "community"),
    story("job", "2026-12-03T10:00:00Z", "jobs"),
    story("old-police", "2026-12-05T10:00:00Z", "police"),
  ];
  assert.deepEqual(archiveNews(entries, "crime").map(p => p.id), ["old-police", "news_1796491845081"]);
  assert.deepEqual(archiveNews(entries, "jobs").map(p => p.id), ["job"]);
  assert.deepEqual(archiveNews(entries, "community").map(p => p.id), ["community"]);
  assert.deepEqual(entries.map(p => p.id), ["news_1796491845081", "community", "job", "old-police"]);
  assert.equal(archiveCategoryOptions("ml").find(x => x.value === "jobs")?.label, "തൊഴിൽ");
  assert.equal(archiveCategoryOptions("ta").find(x => x.value === "crime")?.label, "குற்றம்");
});
