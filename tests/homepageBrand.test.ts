import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import NoticesWidget from "../src/components/NoticesWidget.tsx";

test("home notices share the editorial heading style and only link to the full notice", () => {
  const notice = {
    id: "sample", titleEn: "Notice headline", titleMl: "അറിയിപ്പ്", titleTa: "அறிவிப்பு",
    contentEn: "Full details here", contentMl: "വിശദാംശങ്ങൾ", contentTa: "முழு விவரம்",
    type: "notice", severity: "low", date: "2026-12-21", active: true,
  };
  for (const lang of ["en", "ml", "ta"] as const) {
    const html = renderToStaticMarkup(React.createElement(NoticesWidget, {
      lang, notices: [notice], status: "ready", onRefresh() {},
    }));
    assert.match(html, /<h2 id="notices-heading" lang="en" class="ao-home-section-heading ao-fixed-ui">NOTICES &amp; ALERTS<\/h2>/);
    assert(html.includes('href="/notices/' + lang + '/sample"'));
    assert.doesNotMatch(html, /Full details here|വിശദാംശങ്ങൾ|முழு விவரம்/);
  }
});
