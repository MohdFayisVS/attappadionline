import assert from "node:assert/strict";
import test from "node:test";
import { noticeLocation, noticePath } from "../src/utils/noticeLinks";

test("notice links preserve the selected language and ID", () => {
  for (const language of ["ml", "en", "ta"] as const) {
    const href = new URL(noticePath("notice_123", language), "https://attappadionline.in");
    assert.deepEqual(noticeLocation(href), { id: "notice_123", language });
  }
});

test("old notice links resolve without interfering with news or admin", () => {
  assert.deepEqual(noticeLocation(new URL("https://attappadionline.in/?activeSection=notices&id=notice_123")), { id: "notice_123", language: "ml" });
  assert.equal(noticeLocation(new URL("https://attappadionline.in/?activeSection=notices&id=notice_123#admin-portal-attappadi")), null);
  assert.equal(noticeLocation(new URL("https://attappadionline.in/news/en/news_123")), null);
  assert.equal(noticeLocation(new URL("https://attappadionline.in/notices/en/%2E%2E")), null);
});
