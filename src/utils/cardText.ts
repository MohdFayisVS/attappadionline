/** Wrap complete titles, preserving grapheme clusters for Malayalam and Tamil. */
export function wrapCardText(text: string, maxWidth: number, measure: (line: string) => number): string[] {
  const lines: string[] = [];
  for (const paragraph of (text || "").split("\n")) {
    let line = "";
    for (const word of paragraph.trim().split(/\s+/u).filter(Boolean)) {
      const candidate = line ? line + " " + word : word;
      if (measure(candidate) <= maxWidth) { line = candidate; continue; }
      if (line) { lines.push(line); line = ""; }
      if (measure(word) <= maxWidth) { line = word; continue; }
      const clusters = typeof Intl.Segmenter === "function"
        ? Array.from(new Intl.Segmenter().segment(word), part => part.segment) : Array.from(word);
      for (const cluster of clusters) {
        if (line && measure(line + cluster) > maxWidth) { lines.push(line); line = ""; }
        line += cluster;
      }
    }
    lines.push(line);
  }
  return lines;
}
