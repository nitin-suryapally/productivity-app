import { Suspense } from "react";
import { addTask } from "@/app/actions";
import { usedTags } from "@/lib/queries";
import { TagChips } from "./TagChips";

async function Chips() {
  return <TagChips tags={await usedTags("tasks")} target="quick-add" />;
}

export function QuickAdd() {
  return (
    <form action={addTask} className="mb-6 space-y-2">
      <div className="flex gap-2">
        <label htmlFor="quick-add" className="sr-only">Add a task</label>
        <input id="quick-add" name="text" required autoComplete="off" maxLength={500}
          placeholder="gym every mon 7am !high #health"
          className="flex-1 rounded border px-3 py-2" />
        <button className="rounded bg-black px-4 py-2 text-white">Add</button>
      </div>
      <Suspense><Chips /></Suspense>
    </form>
  );
}
