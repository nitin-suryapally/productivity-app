import { toggleTask, deleteTask, updateTask, snoozeTask } from "@/app/actions";
import { fmtDue, fmtRepeat } from "@/lib/format";
import { scheduledDaysBack, streak } from "@/lib/recurrence";
import { civil, dayKey, localHM } from "@/lib/time";
import type { Task } from "@/lib/types";
import { ConfirmButton } from "./ConfirmButton";

const pad = (n: number) => String(n).padStart(2, "0");
// Same grammar parseQuickAdd accepts; HTML patterns are case-sensitive, hence [Ee].
const WD = "([Ss]un|[Mm]on|[Tt]ue|[Ww]ed|[Tt]hu|[Ff]ri|[Ss]at)[a-zA-Z]*";
const REPEAT_RE = `\\s*([Dd]aily|[Ww]eekly|[Mm]onthly|[Ee]very\\s+([Dd]ay|[Ww]eek|[Mm]onth|${WD}(\\s*(,|and|&)?\\s*${WD})*))\\s*`;
const BTN = "rounded bg-gray-100 px-2 py-1 hover:bg-gray-200";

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
        {/* key changes when the task does, so the panel closes and its defaults refresh after a save */}
        <details key={`${t.title}|${t.due?.getTime()}|${t.priority}|${t.tags}|${fmtRepeat(t.repeat)}`} className="text-sm">
          <summary className="w-fit cursor-pointer text-xs text-gray-400 hover:text-gray-900">Edit</summary>
          {!t.done && t.due && (
            <form action={snoozeTask} className="mt-2 flex gap-2 text-xs">
              <input type="hidden" name="id" value={id} />
              {t.repeat
                ? <button className={BTN}>Skip to next</button>
                : <><button name="days" value="1" className={BTN}>Tomorrow</button>
                    <button name="days" value="7" className={BTN}>Next week</button></>}
            </form>
          )}
          <form action={updateTask} className="mt-2 grid grid-cols-2 gap-2 rounded border p-2">
            <input type="hidden" name="id" value={id} />
            <label className="col-span-2">Title
              <input name="title" required maxLength={500} defaultValue={t.title} className="mt-0.5 w-full rounded border px-2 py-1" />
            </label>
            <label>Date
              <input type="date" name="date" defaultValue={t.due ? dayKey(civil(t.due)) : ""} className="mt-0.5 w-full rounded border px-2 py-1" />
            </label>
            <label>Time
              <input type="time" name="time" defaultValue={t.due && t.hasTime ? `${pad(localHM(t.due).h)}:${pad(localHM(t.due).min)}` : ""}
                className="mt-0.5 w-full rounded border px-2 py-1" />
            </label>
            <label>Priority
              <select name="priority" defaultValue={t.priority ?? ""} className="mt-0.5 w-full rounded border px-2 py-1">
                <option value="">None</option><option value="high">High</option><option value="med">Medium</option><option value="low">Low</option>
              </select>
            </label>
            <label>Repeat
              <input name="repeat" defaultValue={fmtRepeat(t.repeat)} placeholder="every mon, wed · daily"
                pattern={REPEAT_RE} title="Like: daily, weekly, monthly, every day, every mon, every mon, wed and fri" className="mt-0.5 w-full rounded border px-2 py-1" />
            </label>
            <label className="col-span-2">Tags
              <input name="tags" defaultValue={t.tags.map((x) => "#" + x).join(" ")} placeholder="#health #work" className="mt-0.5 w-full rounded border px-2 py-1" />
            </label>
            <button className="col-span-2 rounded bg-black px-3 py-1.5 text-white">Save</button>
          </form>
        </details>
      </div>
      <form action={deleteTask}>
        <input type="hidden" name="id" value={id} />
        <ConfirmButton message={`Delete "${t.title}"?`} aria-label={`Delete "${t.title}"`} className="text-gray-300 hover:text-red-600 focus:text-red-600">✕</ConfirmButton>
      </form>
    </li>
  );
}
