import { Suspense } from "react";
import { tasks } from "@/lib/db";
import { civil, addDays, fromCivil } from "@/lib/time";
import { QuickAdd } from "@/components/QuickAdd";
import { TaskRow } from "@/components/TaskRow";
import type { Task } from "@/lib/types";

const order = (a: Task, b: Task) =>
  (["high", "med", "low", null].indexOf(a.priority) - ["high", "med", "low", null].indexOf(b.priority)) ||
  ((a.due?.getTime() ?? 0) - (b.due?.getTime() ?? 0));

function Section({ title, items, now }: { title: string; items: Task[]; now: Date }) {
  if (!items.length) return null;
  return (
    <section className="mb-6">
      <h2 className="text-sm font-semibold text-gray-500">{title} <span className="font-normal">{items.length}</span></h2>
      <ul className="divide-y">{items.sort(order).map((t) => <TaskRow key={String(t._id)} t={t} now={now} />)}</ul>
    </section>
  );
}

async function TodayList() {
  const col = await tasks();
  const now = new Date(); // after the first await: request time, not build time
  const start = fromCivil(civil(now)), end = fromCivil(addDays(civil(now), 1));
  const open = await col.find({ done: false, $or: [{ due: null }, { due: { $lt: end } }] }).toArray();
  const overdue = open.filter((t) => t.due && t.due < start);
  const today = open.filter((t) => t.due && t.due >= start);
  const undated = open.filter((t) => !t.due);
  if (!open.length) return <p className="text-gray-500">Nothing due. Add something above.</p>;
  return (
    <>
      <Section title="Overdue" items={overdue} now={now} />
      <Section title="Today" items={today} now={now} />
      <Section title="No date" items={undated} now={now} />
    </>
  );
}

export default function TodayPage() {
  return (
    <>
      <h1 className="mb-4 text-2xl font-semibold">Today</h1>
      <QuickAdd />
      <Suspense fallback={<p className="text-gray-400">Loading…</p>}><TodayList /></Suspense>
    </>
  );
}
