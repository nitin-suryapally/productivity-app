import { Suspense } from "react";
import Link from "next/link";
import { diary } from "@/lib/db";
import { addDays, civil, dayKey } from "@/lib/time";
import { DiaryEditor } from "@/components/DiaryEditor";

type SP = Promise<{ date?: string | string[] }>;
const fmtDay = (key: string, opts: Intl.DateTimeFormatOptions) =>
  new Date(key + "T00:00:00Z").toLocaleDateString("en-US", { timeZone: "UTC", ...opts });

async function Diary({ searchParams }: { searchParams: SP }) {
  const [sp, col] = await Promise.all([searchParams, diary()]);
  const today = dayKey(civil(new Date())); // after the first await: request time, not build time
  const asked = String(sp.date ?? "");
  const day = /^\d{4}-\d{2}-\d{2}$/.test(asked) && !isNaN(Date.parse(asked)) && asked <= today ? asked : today;
  // shortcut: lists the newest 100 entries only; add paging or search once there are more
  const [entry, past] = await Promise.all([
    col.findOne({ _id: day }),
    col.find({}, { projection: { text: { $substrCP: ["$text", 0, 140] } } }).sort({ _id: -1 }).limit(100).toArray(),
  ]);
  const d = new Date(day + "T00:00:00Z");
  const prev = dayKey(addDays(d, -1)), next = dayKey(addDays(d, 1));
  const label = fmtDay(day, { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  return (
    <>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Link href={`/diary?date=${prev}`} aria-label="Previous day" className="rounded bg-gray-100 px-2 py-1 hover:bg-gray-200">←</Link>
        <h2 className="font-semibold">{day === today ? "Today · " : ""}{label}</h2>
        {day < today && <Link href={`/diary?date=${next}`} aria-label="Next day" className="rounded bg-gray-100 px-2 py-1 hover:bg-gray-200">→</Link>}
        <form className="ml-auto flex gap-1 text-sm">
          <label htmlFor="diary-date" className="sr-only">Go to date</label>
          <input id="diary-date" type="date" name="date" defaultValue={day} max={today} className="rounded border px-2 py-1" />
          <button className="rounded bg-gray-100 px-2 hover:bg-gray-200">Go</button>
        </form>
      </div>
      <DiaryEditor key={day} day={day} text={entry?.text ?? ""} label={label} />

      <h2 className="mb-2 mt-8 font-semibold">Past entries <span className="font-normal text-gray-500">{past.length}</span></h2>
      {past.length ? (
        <ul className="divide-y text-sm">
          {past.map((e) => (
            <li key={e._id}>
              <Link href={`/diary?date=${e._id}`} className={`flex gap-3 py-2 hover:bg-gray-50 ${e._id === day ? "font-semibold" : ""}`}>
                <span className="w-28 shrink-0 text-gray-500">{fmtDay(e._id, { weekday: "short", day: "numeric", month: "short", year: "2-digit" })}</span>
                <span className="truncate">{e.text}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : <p className="text-sm text-gray-500">No entries yet. Write your first one above.</p>}
    </>
  );
}

export default function DiaryPage({ searchParams }: { searchParams: SP }) {
  return (
    <>
      <h1 className="mb-4 text-2xl font-semibold">Diary</h1>
      <Suspense fallback={<p className="text-gray-400">Loading…</p>}><Diary searchParams={searchParams} /></Suspense>
    </>
  );
}
