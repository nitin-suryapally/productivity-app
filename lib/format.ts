import { civil, daysBetween, tz } from "./time";
import type { Task } from "./types";

export function fmtDue(t: Pick<Task, "due" | "hasTime">, now = new Date()) {
  if (!t.due) return "";
  const diff = daysBetween(civil(now), civil(t.due));
  const time = t.hasTime ? " " + t.due.toLocaleTimeString("en-US", { timeZone: tz(), hour: "numeric", minute: "2-digit" }) : "";
  const label = diff === 0 ? "Today" : diff === 1 ? "Tomorrow" : diff === -1 ? "Yesterday"
    : t.due.toLocaleDateString("en-US", { timeZone: tz(), weekday: diff > 0 && diff < 7 ? "short" : undefined, day: "numeric", month: "short" });
  return label + time;
}

export function fmtRepeat(r: Task["repeat"]) {
  if (!r) return "";
  if (r.unit !== "week" || !r.days?.length) return `every ${r.unit}`;
  return "every " + r.days.map((d) => ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][d]).join(", ");
}

export const fmtDate = (d: Date) => d.toLocaleDateString("en-US", { timeZone: tz(), day: "numeric", month: "short" });
