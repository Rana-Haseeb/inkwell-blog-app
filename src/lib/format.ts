const fullDate = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

export function formatDate(date: Date): string {
  return fullDate.format(date);
}

/** Compact relative time, e.g. "just now", "5m ago", "3d ago". */
export function timeAgo(date: Date): string {
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return "just now";

  const intervals: [number, string][] = [
    [60, "m"],
    [60, "h"],
    [24, "d"],
    [7, "w"],
  ];

  let value = seconds / 60;
  let unit = "m";
  for (let i = 1; i < intervals.length; i += 1) {
    if (value < intervals[i][0]) break;
    value /= intervals[i][0];
    unit = intervals[i][1];
  }

  if (unit === "w" && value >= 4) {
    return formatDate(date);
  }
  return `${Math.floor(value)}${unit} ago`;
}
