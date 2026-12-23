const dayParts = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit"
});
const dayLabel = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata", dateStyle: "full"
});

export function adminDateKey(value: unknown): string | null {
  if (typeof value !== "string" || !value.trim()) return null;
  const timestamp = Date.parse(value);
  if (!Number.isFinite(timestamp)) return null;
  const parts = Object.fromEntries(dayParts.formatToParts(new Date(timestamp)).map(p => [p.type, p.value]));
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    // Validate calendar-only values before preserving their exact date.
    return new Date(timestamp).toISOString().slice(0, 10) === value ? value : null;
  }
  return `${parts.year}-${parts.month}-${parts.day}`;
}

export function groupAdminDates<T>(items: readonly T[], dateOf: (item: T) => unknown) {
  const byDate = new Map<string, { item: T; time: number }[]>();
  for (const item of items) {
    const value = dateOf(item);
    const key = adminDateKey(value) || "undated";
    const group = byDate.get(key) || [];
    const time = typeof value === "string" ? Date.parse(value) : NaN;
    group.push({ item, time: Number.isFinite(time) ? time : 0 });
    byDate.set(key, group);
  }
  return [...byDate.entries()]
    .sort(([a], [b]) => a === "undated" ? 1 : b === "undated" ? -1 : b.localeCompare(a))
    .map(([key, group]) => ({
      key,
      label: key === "undated" ? "No recorded date" : dayLabel.format(new Date(key + "T00:00:00Z")),
      items: [...group].sort((a, b) => b.time - a.time).map(record => record.item)
    }));
}
