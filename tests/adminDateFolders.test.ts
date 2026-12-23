import { test } from "node:test";
import assert from "node:assert/strict";
import { adminDateKey, groupAdminDates } from "../src/utils/adminDateFolders";

test("uses Kerala calendar days and preserves date-only values", () => {
  assert.equal(adminDateKey("2026-12-23T18:29:59Z"), "2026-12-23");
  assert.equal(adminDateKey("2026-12-23T18:30:00Z"), "2026-12-24");
  assert.equal(adminDateKey("2026-12-23"), "2026-12-23");
  assert.equal(adminDateKey("2026-02-30"), null);
  assert.equal(adminDateKey(""), null);
});
test("sorts groups and rows newest first, undated last, preserving every entry", () => {
  const rows = [{id:1,date:"2026-12-22"}, {id:2,date:"2026-12-23T04:00:00Z"}, {id:3,date:""}, {id:4,date:"2026-12-23T11:00:00Z"}];
  const groups=groupAdminDates(rows, row=>row.date);
  assert.deepEqual(groups.map(g=>g.key),["2026-12-23","2026-12-22","undated"]);
  assert.deepEqual(groups.flatMap(g=>g.items.map(r=>r.id)),[4,2,1,3]);
});
