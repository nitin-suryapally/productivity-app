import { Suspense } from "react";
import { goals } from "@/lib/db";
import { addGoal, updateGoal, deleteGoal } from "@/app/actions";
import { fmtDate } from "@/lib/format";
import { ConfirmButton } from "@/components/ConfirmButton";
import { ProgressSlider } from "@/components/ProgressSlider";

async function GoalList() {
  const list = await (await goals()).find().sort({ updatedAt: -1 }).toArray();
  if (!list.length) return <p className="text-gray-500">No goals yet.</p>;
  return (
    <ul className="space-y-4">
      {list.map((g) => {
        const id = String(g._id);
        return (
          <li key={id} className="rounded border p-4">
            <div className="mb-2 flex items-baseline justify-between gap-2">
              <h2 className="font-medium">{g.title}</h2>
              <span className="text-xs text-gray-500">updated {fmtDate(g.updatedAt)}</span>
            </div>
            <div className="mb-3 h-2 rounded bg-gray-100">
              <div className="h-2 rounded bg-green-600" style={{ width: `${g.progress}%` }} />
            </div>
            <form action={updateGoal} className="space-y-2">
              <input type="hidden" name="id" value={id} />
              <label className="flex items-center gap-3 text-sm">
                <span className="w-20">Progress</span>
                <ProgressSlider value={g.progress} />
              </label>
              <label className="block text-sm">
                <span className="sr-only">Notes</span>
                <textarea name="notes" defaultValue={g.notes} rows={2} placeholder="Notes" className="w-full rounded border px-2 py-1" />
              </label>
              <div className="flex gap-2">
                <button className="rounded bg-black px-3 py-1 text-sm text-white">Save</button>
                <ConfirmButton formAction={deleteGoal} message={`Delete goal "${g.title}" and its notes?`} className="rounded px-3 py-1 text-sm text-gray-500 hover:text-red-600">Delete</ConfirmButton>
              </div>
            </form>
          </li>
        );
      })}
    </ul>
  );
}

export default function GoalsPage() {
  return (
    <>
      <h1 className="mb-4 text-2xl font-semibold">Goals</h1>
      <form action={addGoal} className="mb-6 flex gap-2">
        <label htmlFor="goal-title" className="sr-only">New goal</label>
        <input id="goal-title" name="title" required maxLength={300} placeholder="Run a half marathon" className="flex-1 rounded border px-3 py-2" />
        <button className="rounded bg-black px-4 py-2 text-white">Add</button>
      </form>
      <Suspense fallback={<p className="text-gray-400">Loading…</p>}><GoalList /></Suspense>
    </>
  );
}
