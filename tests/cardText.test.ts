import { test } from "node:test";
import assert from "node:assert/strict";
import { wrapCardText } from "../src/utils/cardText";

test("long Malayalam headline is preserved beyond three lines", () => {
  const text = "മത്സ്യസമൃദ്ധി പദ്ധതിയിൽ താൽക്കാലിക നിയമനം; ഡിസംബർ 14 വരെ അപേക്ഷിക്കാം";
  const lines = wrapCardText(text, 22, line => line.length);
  assert.ok(lines.length > 3);
  assert.equal(lines.join(" "), text);
  assert.ok(lines.every(line => line.length <= 22));
});

test("unbroken Tamil text wraps at grapheme boundaries without dropping characters", () => {
  const word = "விண்ணப்பிக்கலாம்விண்ணப்பிக்கலாம்";
  const lines = wrapCardText(word, 8, line => line.length);
  assert.equal(lines.join(""), word);
  assert.ok(lines.length > 1);
  assert.ok(lines.every(line => line.length <= 8 && !/^\p{M}/u.test(line)));
});
