import { test } from "node:test";
import assert from "node:assert/strict";
import { fitNewsShareHeadline, newsShareSummaryLines, NEWS_SHARE_WIDTH, NEWS_SHARE_HEIGHT } from "../src/utils/newsShareLayout";

const measure = (line: string, size: number) => ({ width: [...line].length * size * 0.52 });
test("news exports have a single portrait size and short headlines keep the largest type", () => {
  assert.deepEqual([NEWS_SHARE_WIDTH, NEWS_SHARE_HEIGHT], [1080, 1350]);
  const result = fitNewsShareHeadline("Road works begin", 712, 344, measure);
  assert.equal(result.size, 69);
  assert.deepEqual(result.lines, ["Road works begin"]);
});
test("long Malayalam, Tamil and English headlines fit without truncation", () => {
  for (const text of [
    "അട്ടപ്പാടി ചുരം റോഡ്: ആനമൂളി മുതൽ മുക്കാലി വരെ കലുങ്കുകളുടെ പണി പുരോഗമിക്കുന്നു; ടാറിങ് ജനുവരിയിൽ തുടങ്ങാൻ ലക്ഷ്യം",
    "அட்டப்பாடி மலைச்சாலை: ஆனமூளி முதல் முக்காலி வரை வடிகால் பாலப் பணிகள் நடைபெறுகின்றன; ஜனவரியில் தார் பணி தொடங்க இலக்கு",
    "Road improvement work is continuing between Anamooli and Mukkali as construction crews prepare the ghat road for tarring in January",
  ]) {
    const title = Array(4).fill(text).join(" ");
    const result = fitNewsShareHeadline(title, 712, 344, measure);
    assert.equal(result.lines.join(" "), title);
    assert.ok(result.height <= 344 && result.size < 69);
    assert.ok(result.lines.every(line => measure(line, result.size).width <= 712));
  }
});

test("the optional summary uses a compact first sentence, without the dateline", () => {
  const text = "MANNARKKAD: Tarring is due to begin in January. The next details do not belong on the card.";
  assert.deepEqual(newsShareSummaryLines(text, "en", 800, line => line.length * 8), ["Tarring is due to begin in January."]);
  assert.deepEqual(newsShareSummaryLines("   ", "ml", 800, line => line.length), []);
  const ml = "മണ്ണാർക്കാട്: " + "അട്ടപ്പാടി ചുരം റോഡിൽ പ്രവൃത്തി പുരോഗമിക്കുന്നു ".repeat(20).trim() + ".";
  const lines = newsShareSummaryLines(ml, "ml", 180, line => line.length * 8);
  assert.equal(lines.length, 3);
  assert.ok(lines[2].endsWith("…") && lines.every(line => line.length * 8 <= 180));
});
