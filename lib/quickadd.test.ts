import { test } from "node:test";
import assert from "node:assert/strict";
import { parseQuickAdd, extractTags } from "./quickadd";

process.env.APP_TZ = "Asia/Kolkata";
// Friday 11 Dec 2026, 22:30 IST
const now = new Date("2026-12-11T17:00:00Z");
const iso = (d: Date | null) => d?.toISOString() ?? null;

test("full example", () => {
  const p = parseQuickAdd("gym every mon 7am !high #health", now);
  assert.equal(p.title, "gym");
  assert.deepEqual(p.repeat, { unit: "week", days: [1] });
  assert.equal(p.priority, "high");
  assert.deepEqual(p.tags, ["health"]);
  assert.equal(p.hasTime, true);
  assert.equal(iso(p.due), "2026-12-14T01:30:00.000Z"); // Mon 07:00 IST
});

test("tomorrow, no time", () => {
  const p = parseQuickAdd("call mom tomorrow", now);
  assert.equal(p.title, "call mom");
  assert.equal(p.hasTime, false);
  assert.equal(iso(p.due), "2026-12-11T18:30:00.000Z"); // Sat 00:00 IST
});

test("no date, several tags", () => {
  const p = parseQuickAdd("read book #Learning #fun", now);
  assert.deepEqual(p, { title: "read book", due: null, hasTime: false, repeat: null, priority: null, tags: ["learning", "fun"] });
});

test("every day starts today; month names", () => {
  assert.equal(iso(parseQuickAdd("meditate every day", now).due), "2026-12-10T18:30:00.000Z");
  assert.equal(iso(parseQuickAdd("pay rent dec 20", now).due), "2026-12-19T18:30:00.000Z");
});

test("multiple weekdays", () => {
  assert.deepEqual(parseQuickAdd("run every mon, wed and fri", now).repeat, { unit: "week", days: [1, 3, 5] });
});

test("extractTags", () => {
  assert.deepEqual(extractTags("idea #App #app #yt-video").tags, ["app", "yt-video"]);
});
