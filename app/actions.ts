"use server";
import { ObjectId } from "mongodb";
import { cookies } from "next/headers";
import { refresh } from "next/cache";
import { tasks, goals, ideas, diary } from "@/lib/db";
import { COOKIE, verifyToken } from "@/lib/auth";
import { parseQuickAdd, extractTags } from "@/lib/quickadd";
import { firstOnOrAfter, nextDue } from "@/lib/recurrence";
import { addDays, civil, fromCivil, isRealDay, localHM } from "@/lib/time";
import { IDEA_STATUSES, type IdeaStatus, type Priority } from "@/lib/types";

// Actions are reachable via any route (even /login), so the proxy alone isn't enough.
async function guard() {
  if (!verifyToken((await cookies()).get(COOKIE)?.value)) throw new Error("Unauthorized");
}
const str = (f: FormData, k: string, max = 2000) => String(f.get(k) ?? "").trim().slice(0, max);
const oid = (f: FormData) => new ObjectId(str(f, "id", 24));

export async function addTask(f: FormData) {
  await guard();
  const text = str(f, "text", 500);
  if (!text) return;
  const p = parseQuickAdd(text);
  await (await tasks()).insertOne({ ...p, done: false, completions: [], createdAt: new Date() });
  refresh();
}

export async function toggleTask(f: FormData) {
  await guard();
  const col = await tasks();
  const t = await col.findOne({ _id: oid(f) });
  if (!t) return;
  const now = new Date();
  if (t.repeat) {
    await col.updateOne({ _id: t._id }, { $push: { completions: now }, $set: { due: nextDue(t, now) } });
  } else {
    await col.updateOne({ _id: t._id }, { $set: { done: !t.done, completions: t.done ? [] : [now] } });
  }
  refresh();
}

export async function updateTask(f: FormData) {
  await guard();
  const title = str(f, "title", 500);
  if (!title) return;
  const date = str(f, "date", 10), time = str(f, "time", 5);
  const rep = str(f, "repeat", 100); // "every mon, wed" / "daily": reuse the quick-add grammar
  const repeat = rep ? parseQuickAdd(rep).repeat : null;
  if (rep && !repeat) return; // the form's pattern blocks this; never silently drop a repeat
  const hasTime = /^\d{2}:\d{2}$/.test(time);
  let day = /^\d{4}-\d{2}-\d{2}$/.test(date) ? new Date(date + "T00:00:00Z") : null;
  if (!day && (repeat || hasTime)) day = civil(new Date()); // same rule as quick-add
  if (day && repeat) day = firstOnOrAfter(repeat, day);
  const [h, min] = hasTime ? time.split(":").map(Number) : [0, 0];
  const prio = str(f, "priority", 4);
  const tags = [...new Set(str(f, "tags", 500).split(/[\s,]+/).map((s) => s.replace(/^#/, "").toLowerCase())
    .filter((s) => /^[\p{L}\p{N}_-]+$/u.test(s)))];
  await (await tasks()).updateOne({ _id: oid(f) }, { $set: {
    title, due: day ? fromCivil(day, h, min) : null, hasTime, repeat,
    priority: ["high", "med", "low"].includes(prio) ? (prio as Priority) : null, tags,
  } });
  refresh();
}

/** Recurring: skip to the next scheduled day (no tick, so the streak honestly breaks). One-off: push by `days`. */
export async function snoozeTask(f: FormData) {
  await guard();
  const col = await tasks();
  const t = await col.findOne({ _id: oid(f) });
  if (!t) return;
  const now = new Date();
  let due = nextDue(t, now);
  if (!t.repeat) {
    const days = Math.min(30, Math.max(1, Number(f.get("days")) || 1));
    const { h, min } = t.due && t.hasTime ? localHM(t.due) : { h: 0, min: 0 };
    due = fromCivil(addDays(civil(now), days), h, min);
  }
  await col.updateOne({ _id: t._id }, { $set: { due } });
  refresh();
}

export async function deleteTask(f: FormData) {
  await guard();
  await (await tasks()).deleteOne({ _id: oid(f) });
  refresh();
}

export async function addGoal(f: FormData) {
  await guard();
  const title = str(f, "title", 300);
  if (!title) return;
  await (await goals()).insertOne({ title, progress: 0, notes: "", updatedAt: new Date() });
  refresh();
}

export async function updateGoal(f: FormData) {
  await guard();
  const progress = Math.min(100, Math.max(0, Math.round(Number(f.get("progress")) || 0)));
  await (await goals()).updateOne({ _id: oid(f) }, { $set: { progress, notes: str(f, "notes", 5000), updatedAt: new Date() } });
  refresh();
}

export async function deleteGoal(f: FormData) {
  await guard();
  await (await goals()).deleteOne({ _id: oid(f) });
  refresh();
}

export async function addIdea(f: FormData) {
  await guard();
  const text = str(f, "text", 10000);
  if (!text) return;
  const now = new Date();
  await (await ideas()).insertOne({ text, tags: extractTags(text).tags, status: "new", createdAt: now, updatedAt: now });
  refresh();
}

export async function setIdeaStatus(id: string, status: IdeaStatus) {
  await guard();
  if (!IDEA_STATUSES.includes(status)) throw new Error("Bad status");
  await (await ideas()).updateOne({ _id: new ObjectId(id) }, { $set: { status, updatedAt: new Date() } });
  refresh();
}

export async function deleteIdea(f: FormData) {
  await guard();
  await (await ideas()).deleteOne({ _id: oid(f) });
  refresh();
}

/** Autosaved from the diary editor. Empty text deletes the day's entry. */
export async function saveDiary(day: string, text: string) {
  await guard();
  if (!isRealDay(day)) throw new Error("Bad day");
  const col = await diary();
  if (!text.trim()) await col.deleteOne({ _id: day });
  else await col.updateOne({ _id: day }, { $set: { text: text.slice(0, 100_000), updatedAt: new Date() } }, { upsert: true });
  refresh();
}
