import { wrapCardText } from "./cardText";

export const NEWS_SHARE_WIDTH = 1080;
export const NEWS_SHARE_HEIGHT = 1350;

// Breaking articles get a distinct urgency treatment without replacing the
// masthead's established charcoal/green brand, or changing regular cards.
export function breakingNewsShareStyle(category: unknown) {
  return category === "breaking"
    ? { banner: "#b91c1c", label: "#ffffff", horizontalPadding: 12, height: 36 }
    : null;
}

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

export function newsShareSummaryLines(body: string, lang: string, width: number, measure: (line: string) => number) {
  const text = body.trim()
    .replace(/^[\p{L}\p{M}][\p{L}\p{M} .–-]{0,26}:\s+/u, "")
    .replace(/\s+/gu, " ");
  if (!text) return [];
  const sentences = typeof Intl.Segmenter === "function"
    ? new Intl.Segmenter(lang, { granularity: "sentence" }).segment(text)[Symbol.iterator]().next().value?.segment
    : text.split(/(?<=[.!?।])\s+/u, 1)[0];
  const first = (sentences || text).trim();
  const full = wrapCardText(first, width, measure);
  if (full.length <= 3) return full;
  const shortened = wrapCardText(first, width - measure("…"), measure).slice(0, 3);
  shortened[2] = shortened[2].replace(/[,;:]+$/u, "") + "…";
  return shortened;
}
