import { test } from "node:test";
import assert from "node:assert/strict";
import { fitNewsShareHeadline, NEWS_SHARE_WIDTH, NEWS_SHARE_HEIGHT } from "../src/utils/newsShareLayout";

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
