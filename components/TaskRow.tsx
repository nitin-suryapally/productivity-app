import { toggleTask, deleteTask } from "@/app/actions";
import { fmtDue, fmtRepeat } from "@/lib/format";
import { scheduledDaysBack, streak } from "@/lib/recurrence";
import { civil, dayKey } from "@/lib/time";
import type { Task } from "@/lib/types";

const PRIO_STYLE = { high: "text-red-600", med: "text-amber-600", low: "text-gray-400" };

export function TaskRow({ t, now }: { t: Task; now: Date }) {
  const id = String(t._id);
  const overdue = t.due && !t.done && t.due < now && (t.hasTime || civil(t.due) < civil(now));
  const s = t.repeat
    ? streak(scheduledDaysBack(t, now), new Set(t.completions.map((c) => dayKey(civil(c)))), dayKey(civil(now)))
    : 0;
  return (
    <li className="group flex items-start gap-3 py-2">
      <form action={toggleTask}>
        <input type="hidden" name="id" value={id} />
        <button aria-label={t.done ? `Mark "${t.title}" not done` : `Complete "${t.title}"`}
          className={`mt-0.5 h-5 w-5 rounded-full border-2 ${t.done ? "border-gray-400 bg-gray-400" : "border-gray-400 hover:bg-gray-100"}`} />
      </form>
      <div className="min-w-0 flex-1">
        <p className={t.done ? "text-gray-400 line-through" : ""}>
          {t.priority && <span className={`mr-1 font-bold ${PRIO_STYLE[t.priority]}`}>!</span>}
          {t.title}
        </p>
        <p className="flex flex-wrap gap-x-2 text-xs text-gray-500">
          {t.due && <span className={overdue ? "text-red-600" : ""}>{fmtDue(t, now)}</span>}
          {t.repeat && <span>↻ {fmtRepeat(t.repeat)}</span>}
          {s > 0 && <span>🔥 {s}</span>}
          {t.tags.map((tag) => <span key={tag} className="text-blue-600">#{tag}</span>)}
        </p>
      </div>
      <form action={deleteTask}>
        <input type="hidden" name="id" value={id} />
        <button aria-label={`Delete "${t.title}"`} className="text-gray-300 hover:text-red-600 focus:text-red-600">✕</button>
      </form>
    </li>
  );
}
