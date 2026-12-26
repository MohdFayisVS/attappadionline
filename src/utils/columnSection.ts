import type { ColumnSection, OpinionItem } from "../types";

export function isColumnSection(value: unknown): value is ColumnSection {
  return value === "editorial" || value === "readers";
}

// Existing unclassified opinions remain reader contributions.
export function columnSection(item: Pick<OpinionItem, "section">): ColumnSection {
  return item.section === "editorial" ? "editorial" : "readers";
}

export function publishedColumns(items: OpinionItem[], section: ColumnSection): OpinionItem[] {
  return items.filter(item => item.approved === true && columnSection(item) === section)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
