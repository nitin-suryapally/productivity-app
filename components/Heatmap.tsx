import { heatmapCells, scheduledDaysBack, type Cell } from "@/lib/recurrence";
import { addDays, civil, dayKey, weekStart } from "@/lib/time";
import type { Task } from "@/lib/types";

const WEEKS = 12;
const STYLE: Record<Cell, string> = {
  done: "bg-green-600",
  missed: "bg-gray-300",
  open: "border border-green-600",
  off: "bg-gray-100",
};

/** Last 12 weeks, one column per week (Mon at top). */
export function Heatmap({ t, now }: { t: Task; now: Date }) {
  const start = addDays(weekStart(now), -7 * (WEEKS - 1));
  const days = Array.from({ length: WEEKS * 7 }, (_, i) => addDays(start, i));
  const cells = heatmapCells(
    days,
    new Set(scheduledDaysBack(t, now).map(dayKey)),
    new Set(t.completions.map((c) => dayKey(civil(c)))),
    dayKey(civil(now)),
  );
  const done = cells.filter((c) => c === "done").length;
  const due = done + cells.filter((c) => c === "missed").length;
  return (
    <div role="img" aria-label={`${t.title}: ${done} of ${due} scheduled days done in the last ${WEEKS} weeks`}
      className="mt-1 grid w-fit grid-flow-col grid-rows-7 gap-0.5">
      {days.map((d, i) => <span key={i} title={`${dayKey(d)} · ${cells[i]}`} className={`h-2.5 w-2.5 rounded-sm ${STYLE[cells[i]]}`} />)}
    </div>
  );
}
