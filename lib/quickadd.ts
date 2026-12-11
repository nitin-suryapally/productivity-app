import * as chrono from "chrono-node";
import type { Priority, Repeat } from "./types";
import { civil, fromCivil, tzOffset } from "./time";
import { firstOnOrAfter } from "./recurrence";

const WD = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
const WD_RE = "(?:sun|mon|tue|wed|thu|fri|sat)[a-z]*";
const PRIO: Record<string, Priority> = { high: "high", h: "high", med: "med", medium: "med", m: "med", low: "low", l: "low" };

export type Parsed = { title: string; due: Date | null; hasTime: boolean; repeat: Repeat | null; priority: Priority | null; tags: string[] };

/** "#Health #app-ideas" anywhere in text → ["health", "app-ideas"]. Shared by tasks and ideas. */
export function extractTags(text: string) {
  const tags = [...text.matchAll(/(?:^|\s)#([\p{L}\p{N}_-]+)/gu)].map((m) => m[1].toLowerCase());
  return { tags: [...new Set(tags)], rest: text.replace(/(?:^|\s)#[\p{L}\p{N}_-]+/gu, " ") };
}

export function parseQuickAdd(input: string, now = new Date()): Parsed {
  let text = ` ${input} `;

  let priority: Priority | null = null;
  text = text.replace(/\s!(high|medium|med|low|h|m|l)\b/i, (_, p) => ((priority = PRIO[p.toLowerCase()]), " "));

  const t = extractTags(text);
  text = t.rest;

  let repeat: Repeat | null = null;
  const daily = /\s(?:every\s+day|daily)\b/i, weekly = /\s(?:every\s+week|weekly)\b/i, monthly = /\s(?:every\s+month|monthly)\b/i;
  const days = new RegExp(`\\severy\\s+(${WD_RE}(?:\\s*(?:,|and|&)?\\s*${WD_RE})*)`, "i");
  if (daily.test(text)) { repeat = { unit: "day" }; text = text.replace(daily, " "); }
  else if (weekly.test(text)) { repeat = { unit: "week" }; text = text.replace(weekly, " "); }
  else if (monthly.test(text)) { repeat = { unit: "month" }; text = text.replace(monthly, " "); }
  else {
    const m = text.match(days);
    if (m) {
      const list = [...m[1].toLowerCase().matchAll(new RegExp(WD_RE, "g"))].map((x) => WD.indexOf(x[0].slice(0, 3)));
      repeat = { unit: "week", days: [...new Set(list)].sort() };
      text = text.replace(days, " ");
    }
  }

  // Dates are read in APP_TZ, not the server's zone.
  const ref = { instant: now, timezone: tzOffset(now) / 60000 };
  const hit = chrono.parse(text, ref, { forwardDate: true })[0];
  let day: Date | null = null, h = 0, min = 0, hasTime = false;
  if (hit) {
    const s = hit.start;
    if (s.isCertain("day") || s.isCertain("weekday") || s.isCertain("month")) {
      day = new Date(Date.UTC(s.get("year")!, s.get("month")! - 1, s.get("day")!));
    }
    if (s.isCertain("hour")) { hasTime = true; h = s.get("hour")!; min = s.get("minute") ?? 0; }
    text = text.replace(hit.text, " ");
  }
  if (repeat) day = firstOnOrAfter(repeat, day ?? civil(now));
  else if (hasTime && !day) day = civil(now);

  const title = text.replace(/\s+/g, " ").trim() || input.trim();
  return { title, due: day ? fromCivil(day, h, min) : null, hasTime, repeat, priority, tags: t.tags };
}
