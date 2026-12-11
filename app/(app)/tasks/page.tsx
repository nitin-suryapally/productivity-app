import { Suspense } from "react";
import Link from "next/link";
import type { Filter } from "mongodb";
import { tasks } from "@/lib/db";
import { usedTags } from "@/lib/queries";
import { QuickAdd } from "@/components/QuickAdd";
import { TaskRow } from "@/components/TaskRow";
import type { Task } from "@/lib/types";

type SP = Promise<{ [k: string]: string | string[] | undefined }>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

async function AllTasks({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const tag = one(sp.tag), prio = one(sp.prio), showDone = one(sp.done) === "1";
  const q: Filter<Task> = {};
  if (!showDone) q.done = false;
  if (tag) q.tags = tag;
  if (["high", "med", "low"].includes(prio)) q.priority = prio as Task["priority"];
  const [list, tags] = await Promise.all([
    (await tasks()).find(q).sort({ done: 1, due: 1, createdAt: -1 }).limit(500).toArray(),
    usedTags("tasks"),
  ]);
  const href = (over: Record<string, string>) => {
    const p = new URLSearchParams({ ...(tag && { tag }), ...(prio && { prio }), ...(showDone && { done: "1" }), ...over });
    for (const [k, v] of [...p]) if (!v) p.delete(k);
    return `/tasks?${p}`;
  };
  const chip = (active: boolean) => `rounded px-2 py-0.5 ${active ? "bg-black text-white" : "bg-gray-100 hover:bg-gray-200"}`;
  const now = new Date();
  return (
    <>
      <div className="mb-4 flex flex-wrap gap-1 text-xs">
        {["high", "med", "low"].map((p) => (
          <Link key={p} href={href({ prio: prio === p ? "" : p })} className={chip(prio === p)}>!{p}</Link>
        ))}
        {tags.map((t) => <Link key={t} href={href({ tag: tag === t ? "" : t })} className={chip(tag === t)}>#{t}</Link>)}
        <Link href={href({ done: showDone ? "" : "1" })} className={chip(showDone)}>show done</Link>
      </div>
      {list.length ? (
        <ul className="divide-y">{list.map((t) => <TaskRow key={String(t._id)} t={t} now={now} />)}</ul>
      ) : <p className="text-gray-500">No tasks match.</p>}
    </>
  );
}

export default function TasksPage({ searchParams }: { searchParams: SP }) {
  return (
    <>
      <h1 className="mb-4 text-2xl font-semibold">All tasks</h1>
      <QuickAdd />
      <Suspense fallback={<p className="text-gray-400">Loading…</p>}><AllTasks searchParams={searchParams} /></Suspense>
    </>
  );
}
