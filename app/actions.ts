"use server";
import { ObjectId } from "mongodb";
import { cookies } from "next/headers";
import { refresh } from "next/cache";
import { tasks, goals, ideas } from "@/lib/db";
import { COOKIE, verifyToken } from "@/lib/auth";
import { parseQuickAdd, extractTags } from "@/lib/quickadd";
import { nextDue } from "@/lib/recurrence";
import { IDEA_STATUSES, type IdeaStatus } from "@/lib/types";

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
