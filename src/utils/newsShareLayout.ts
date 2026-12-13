import { wrapCardText } from "./cardText";

export const NEWS_SHARE_WIDTH = 1080;
export const NEWS_SHARE_HEIGHT = 1350;

type LineMetrics = { width: number; actualBoundingBoxAscent?: number; actualBoundingBoxDescent?: number };
export function fitNewsShareHeadline(title: string, width: number, maxHeight: number, measure: (line: string, size: number) => LineMetrics) {
  for (let size = 69; ; size = size > 6 ? size - 1 : size * 0.8) {
    const lines = wrapCardText(title, width, line => measure(line, size).width);
    const metrics = lines.map(line => measure(line, size));
    const ascent = Math.max(size * 0.84, ...metrics.map(m => m.actualBoundingBoxAscent || 0));
    const descent = Math.max(size * 0.19, ...metrics.map(m => m.actualBoundingBoxDescent || 0));
    const step = Math.max(size * 1.25, ascent + descent + size * 0.08);
    const height = (lines.length - 1) * step + ascent + descent;
    if (height <= maxHeight && metrics.every(m => m.width <= width)) {
      return { lines, size, ascent, step, height };
    }
  }
}
