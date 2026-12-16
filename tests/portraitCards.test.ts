import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { NEWS_SHARE_WIDTH, NEWS_SHARE_HEIGHT, fitNewsShareHeadline } from "../src/utils/newsShareLayout";
import { CARD_BRAND } from "../src/utils/portraitCardBrand";

const read = (name: string) => readFileSync(new URL(`../src/components/${name}.tsx`, import.meta.url), "utf8");

test("shareable card features use the same fixed portrait export", () => {
  assert.deepEqual([NEWS_SHARE_WIDTH, NEWS_SHARE_HEIGHT], [1080, 1350]);
  for (const component of ["ShareCardModal", "ExploreAttappadi", "SocialCardGenerator", "AdvancedNewsDesignStudio", "AdMaker"]) {
    const source = read(component);
    assert.match(source, /NEWS_SHARE_WIDTH/);
    assert.match(source, /NEWS_SHARE_HEIGHT/);
    assert.match(source, /CARD_BRAND/);
  }
  assert.match(read("SocialCardGenerator"), /scale: 1/);
  assert.match(read("AdMaker"), /isBanner \? 1200 : NEWS_SHARE_WIDTH/);
  assert.match(read("AdMaker"), /isBanner \? 400 : NEWS_SHARE_HEIGHT/);
  assert.equal(CARD_BRAND.mark, "/attappadi-mark.svg");
  assert.match(CARD_BRAND.font, /Playfair Display/);
});

test("an extended Tamil LPG headline fits without dropping any words", () => {
  const name = "மாதா இன்டேன் அகளி மற்றும் அட்டப்பாடி பகுதிகளுக்கான இன்றைய சமையல் எரிவாயு விநியோகம்";
  const fit = fitNewsShareHeadline(name, 712, 240, (text, size) => ({ width: Array.from(text).length * size * 0.64 }));
  assert.equal(fit.lines.join(" "), name);
  assert.ok(fit.height <= 240);
});

test("LPG keeps delivery details in their selected language and hides missing hotlines", () => {
  const source = read("ShareCardModal");
  assert.match(source, /lpg\.areasTa \|\| lpg\.areasEn/);
  assert.match(source, /lpg\.statusTa \|\| lpg\.statusEn/);
  assert.match(source, /lpg\.contact\?\.trim\(\) \?/);
  assert.match(source, /new File\(\[currentOutput\.blob\]/);
  assert.match(source, /link\.href = currentOutput\.url/);
});
