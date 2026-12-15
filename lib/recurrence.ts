import type { Repeat, Task } from "./types";
import { addDays, addMonths, civil, dayKey, fromCivil, localHM } from "./time";

/** Is local `day` a scheduled day? `anchor` is a known scheduled day (sets the weekday/day-of-month). */
export function occursOn(repeat: Repeat, day: Date, anchor: Date) {
  if (repeat.unit === "day") return true;
  if (repeat.unit === "week") {
    const days = repeat.days?.length ? repeat.days : [anchor.getUTCDay()];
    return days.includes(day.getUTCDay());
  }
  // Monthly: same day of month as the anchor, clamped to short months.
  return dayKey(addMonths(day, 0, anchor.getUTCDate())) === dayKey(day);
}

/** First scheduled day on or after `from`. */
export function firstOnOrAfter(repeat: Repeat, from: Date, anchor = from) {
  if (repeat.unit === "month") {
    for (let i = 0; i < 2; i++) {
      const c = addMonths(from, i, anchor.getUTCDate());
      if (c >= from) return c;
    }
  }
  for (let i = 0; i < 7; i++) {
    const c = addDays(from, i);
    if (occursOn(repeat, c, anchor)) return c;
  }
  return from;
}

/**
 * Due date after ticking a recurring task on `now`: the first scheduled day after
 * both its due day and today, so an overdue habit jumps forward instead of piling up.
 */
export function nextDue(task: Pick<Task, "due" | "repeat" | "hasTime">, now: Date): Date | null {
  if (!task.repeat) return null;
  const today = civil(now);
  const dueDay = task.due ? civil(task.due) : today;
  const base = dueDay > today ? dueDay : today;
  const day = firstOnOrAfter(task.repeat, addDays(base, 1), dueDay);
  if (!task.hasTime || !task.due) return fromCivil(day);
  const { h, min } = localHM(task.due);
  return fromCivil(day, h, min);
}

/**
 * Scheduled days from today backwards (newest first), stopping at the task's creation day.
 * `anchor` is the current due day, which is always a scheduled day.
 */
export function scheduledDaysBack(task: Pick<Task, "repeat" | "due" | "createdAt">, now: Date, max = 400): Date[] {
  if (!task.repeat) return [];
  const start = civil(task.createdAt);
  const anchor = task.due ? civil(task.due) : civil(now);
  const out: Date[] = [];
  for (let d = civil(now), i = 0; d >= start && i < max; d = addDays(d, -1), i++) {
    if (occursOn(task.repeat, d, anchor)) out.push(d);
  }
  return out;
}

/**
 * Current streak for a recurring task, shown as "🔥 n".
 *
 * @param scheduled  scheduled local days, newest first; scheduled[0] is today if today is a scheduled day
 * @param completed  set of dayKey()s on which the task was ticked off
 * @param todayKey   dayKey() of today
 */
export function streak(scheduled: Date[], completed: Set<string>, todayKey: string): number {
  // A scheduled day counts as done if ticked any time before the next scheduled day,
  // so a Monday habit ticked on Tuesday still counts. "YYYY-MM-DD" keys sort as dates.
  const done = [...completed];
  let n = 0;
  for (let i = 0; i < scheduled.length; i++) {
    const from = dayKey(scheduled[i]);
    const until = i === 0 ? "9999-12-31" : dayKey(scheduled[i - 1]);
    const hit = done.some((k) => k >= from && k < until);
    if (hit) n++;
    else if (from === todayKey) continue; // today is still open: not a miss yet
    else break;
  }
  return n;
}

export type Cell = "done" | "missed" | "open" | "off";

/**
 * Heatmap state of each day in `days` (oldest first).
 *
 * @param scheduled  dayKey()s of scheduled days, from scheduledDaysBack (today back to creation; never future days)
 * @param completed  dayKey()s on which the task was ticked off
 * @param todayKey   dayKey() of today
 */
export function heatmapCells(days: Date[], scheduled: Set<string>, completed: Set<string>, todayKey: string): Cell[] {
  // Same rule as streak(): a tick counts for a scheduled day until the next scheduled day,
  // so a late tick colours the day it was due. Ticks on unscheduled days don't get their own cell.
  const sched = [...scheduled].sort();
  const done = [...completed];
  return days.map((d) => {
    const k = dayKey(d);
    if (!scheduled.has(k)) return "off";
    const until = sched.find((s) => s > k) ?? "9999-12-31";
    if (done.some((c) => c >= k && c < until)) return "done";
    return k === todayKey ? "open" : "missed";
  });
}
