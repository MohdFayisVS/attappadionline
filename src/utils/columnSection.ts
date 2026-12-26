import type { ColumnSection, OpinionItem } from "../types";

export function isColumnSection(value: unknown): value is ColumnSection {
  return value === "editorial" || value === "readers";
}

// The river safety editorial was published before the section field existed.
// Preserve the explicit editorial placement of this one verified record;
// all other legacy opinions remain reader contributions, and any later
// administrator selection always overrides the legacy classification.
export function columnSection(item: Pick<OpinionItem, "id" | "section">): ColumnSection {
  if (isColumnSection(item.section)) return item.section;
  return item.id === "opinion_1798278042444" ? "editorial" : "readers";
}

export function publishedColumns(items: OpinionItem[], section: ColumnSection, limit?: number): OpinionItem[] {
  const sorted = items.filter(item => item.approved === true && columnSection(item) === section)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return limit === undefined ? sorted : sorted.slice(0, limit);
}
