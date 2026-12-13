import { test } from "node:test";
import assert from "node:assert/strict";
import { newsShareArtworkCrop } from "../src/utils/newsShareArtwork";

test("recovers just the illustration area of the new cover at native and exported sizes", () => {
  for (const [width, height] of [[1280, 720], [1200, 675]]) {
    const result = newsShareArtworkCrop(width, height, (x, y) => {
      const fx = Math.round(x * 1280 / width);
      const fy = Math.round(y * 720 / height);
      if (fx === 113) return [34, 33, 32];
      if (fx === 180 || (fx === 666 && fy < 550)) return [144, 196, 77];
      return [253, 253, 253];
    });
    assert.ok(result);
    assert.ok(result.x >= width * 0.25 && result.y >= height * 0.10);
    assert.ok(result.y + result.height < height * 0.64);
  }
});

test("does not crop ordinary photos or a green image as though they were branded", () => {
  assert.equal(newsShareArtworkCrop(1200, 675, () => [144, 197, 76]), null);
  assert.equal(newsShareArtworkCrop(1200, 675, () => [247, 248, 249]), null);
  assert.equal(newsShareArtworkCrop(1200, 800, () => { throw Error("should not sample"); }), null);
});
