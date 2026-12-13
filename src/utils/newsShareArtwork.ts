type Rgb = readonly [number, number, number];

// Identify the current Attappadi cover frame by its fixed footer colors, not by
// an article ID or filename. Unframed photos keep their original source area.
export function newsShareArtworkCrop(width: number, height: number, pixel: (x: number, y: number) => Rgb) {
  if (Math.abs(width / height - 16 / 9) > 0.018) return null;
  const samples: Array<[number, number, Rgb]> = [
    [180, 667, [144, 197, 76]], // vertical green leg
    [666, 532, [144, 197, 76]], // horizontal green bar, clear of lettering
    [113, 528, [32, 32, 32]], // dark emblem, clear of its symbol
    [1010, 670, [253, 253, 253]], // white outside the frame
    [55, 620, [253, 253, 253]],
  ];
  const sx = width / 1280;
  const sy = height / 720;
  if (!samples.every(([x, y, expected]) => pixel(Math.round(x * sx), Math.round(y * sy))
      .every((channel, i) => Math.abs(channel - expected[i]) <= 24))) return null;
  return { x: 325 * sx, y: 72 * sy, width: 839 * sx, height: 385 * sy };
}
