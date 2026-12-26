import { test } from "node:test";
import assert from "node:assert/strict";
import { columnSection, isColumnSection, publishedColumns } from "../src/utils/columnSection";
import type { OpinionItem } from "../src/types";
const item = (id: string, extras: Partial<OpinionItem> = {}): OpinionItem => ({
  id, authorName: "Test", titleEn: "", titleMl: "", contentEn: "", contentMl: "",
  createdAt: "2026-12-26", approved: true, ...extras
});
test("editorial columns and reader submissions are mutually exclusive; legacy readers remain readers", () => {
  const entries = [item("legacy"), item("editorial", {section: "editorial"}),
    item("reader", {section: "readers", createdAt: "2026-12-27"}),
    item("pending", {section: "editorial", approved: false})];
  assert.deepEqual(publishedColumns(entries, "editorial").map(i => i.id), ["editorial"]);
  assert.deepEqual(publishedColumns(entries, "readers").map(i => i.id), ["reader", "legacy"]);
  assert.equal(columnSection(entries[0]), "readers");
  assert.equal(columnSection(item("opinion_1798278042444")), "editorial");
  assert.equal(columnSection(item("opinion_1798278042444", {section: "readers"})), "readers");
  assert.equal(isColumnSection("editorial"), true);
  assert.equal(isColumnSection("unknown"), false);
});

test("homepage preview shows only the newest published editorial", () => {
  const entries = [item("old", {section: "editorial", createdAt: "2026-12-25"}),
    item("latest", {section: "editorial", createdAt: "2026-12-26"}),
    item("reader", {section: "readers", createdAt: "2026-12-27"}),
    item("draft", {section: "editorial", createdAt: "2026-12-28", approved: false})];
  assert.deepEqual(publishedColumns(entries, "editorial", 1).map(i=>i.id), ["latest"]);
  assert.deepEqual(publishedColumns(entries, "editorial").map(i=>i.id), ["latest", "old"]);
});
