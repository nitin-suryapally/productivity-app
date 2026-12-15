import { test } from "node:test";
import assert from "node:assert/strict";
import { nextDue, scheduledDaysBack, streak, heatmapCells } from "./recurrence";
import { dayKey, fromCivil } from "./time";

process.env.APP_TZ = "Asia/Kolkata";
const day = (s: string) => new Date(`${s}T00:00:00Z`);
const now = fromCivil(day("2026-12-11"), 22, 30); // Fri 22:30 IST

test("weekly keeps the time and moves to next Monday", () => {
  const due = fromCivil(day("2026-12-07"), 7); // last Mon 07:00, overdue
  const n = nextDue({ due, hasTime: true, repeat: { unit: "week", days: [1] } }, now);
  assert.equal(n!.toISOString(), fromCivil(day("2026-12-14"), 7).toISOString());
});

test("daily overdue jumps to tomorrow", () => {
  const n = nextDue({ due: fromCivil(day("2026-12-08")), hasTime: false, repeat: { unit: "day" } }, now);
  assert.equal(n!.toISOString(), fromCivil(day("2026-12-12")).toISOString());
});

test("monthly on the 31st clamps to short months", () => {
  const jan31 = fromCivil(day("2027-01-31"));
  const n = nextDue({ due: jan31, hasTime: false, repeat: { unit: "month" } }, fromCivil(day("2027-01-31"), 9));
  assert.equal(n!.toISOString(), fromCivil(day("2027-02-28")).toISOString());
});

test("scheduledDaysBack lists Mon/Wed/Fri newest first", () => {
  const t = { repeat: { unit: "week" as const, days: [1, 3, 5] }, due: fromCivil(day("2026-12-14")), createdAt: fromCivil(day("2026-12-01")) };
  assert.deepEqual(scheduledDaysBack(t, now).map(dayKey), ["2026-12-11", "2026-12-09", "2026-12-07", "2026-12-04", "2026-12-02"]);
});

test("streak", () => {
  const sched = ["2026-12-11", "2026-12-10", "2026-12-09", "2026-12-08"].map(day);
  const today = "2026-12-11";
  assert.equal(streak(sched, new Set(["2026-12-11", "2026-12-10", "2026-12-09"]), today), 3, "unbroken");
  assert.equal(streak(sched, new Set(["2026-12-10", "2026-12-09"]), today), 2, "today still open does not break it");
  assert.equal(streak(sched, new Set(["2026-12-11", "2026-12-09"]), today), 1, "a missed day breaks it");
  assert.equal(streak(sched, new Set(), today), 0, "nothing done");
});

test("streak credits a weekly habit ticked a day late", () => {
  // Mon habit: scheduled 7 Dec and 30 Nov; today Fri 11 Dec is not a scheduled day.
  const sched = ["2026-12-07", "2026-11-30"].map(day);
  assert.equal(streak(sched, new Set(["2026-12-08", "2026-11-30"]), "2026-12-11"), 2, "Tuesday tick counts for Monday");
  assert.equal(streak(sched, new Set(["2026-11-30"]), "2026-12-11"), 0, "missed last Monday breaks it");
});

test("heatmapCells: late tick fills the due day, today stays open", () => {
  // Mon/Thu habit; today Thu 10 Dec. Mon 30 Nov ticked late on Tue, Thu 3 Dec missed, Mon 7 Dec on time.
  const days = ["2026-11-30", "2026-12-01", "2026-12-03", "2026-12-07", "2026-12-10", "2026-12-11"].map(day);
  const sched = new Set(["2026-11-30", "2026-12-03", "2026-12-07", "2026-12-10"]);
  const cells = heatmapCells(days, sched, new Set(["2026-12-01", "2026-12-07"]), "2026-12-10");
  assert.deepEqual(cells, ["done", "off", "missed", "done", "open", "off"]);
});
