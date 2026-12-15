import { Suspense } from "react";
import { tasks, goals, ideas } from "@/lib/db";
import { civil, dayKey, fromCivil, weekStart, addDays } from "@/lib/time";
import { scheduledDaysBack, streak } from "@/lib/recurrence";
import { fmtDate, fmtDue, fmtRepeat } from "@/lib/format";
import { Heatmap } from "@/components/Heatmap";

const DAY = 86_400_000;

function Block({ title, empty, children, count }: { title: string; empty: string; children: React.ReactNode; count: number }) {
  return (
    <section className="mb-8">
      <h2 className="mb-2 font-semibold">{title} <span className="font-normal text-gray-500">{count}</span></h2>
      {count ? <ul className="space-y-1 text-sm">{children}</ul> : <p className="text-sm text-gray-500">{empty}</p>}
    </section>
  );
}

async function Review() {
  const [T, G, I] = await Promise.all([tasks(), goals(), ideas()]);
  const now = new Date(); // after the first await: request time, not build time
  const wk = fromCivil(weekStart(now)), today = fromCivil(civil(now));
  const [doneOnce, recurring, slipped, staleGoals, waitingIdeas] = await Promise.all([
    T.find({ repeat: null, done: true, completions: { $gte: wk } }).toArray(),
    T.find({ repeat: { $ne: null } }).toArray(),
    T.find({ done: false, due: { $lt: today } }).sort({ due: 1 }).toArray(),
    G.find({ updatedAt: { $lt: new Date(now.getTime() - 7 * DAY) }, progress: { $lt: 100 } }).toArray(),
    I.find({ status: "new", createdAt: { $lt: new Date(now.getTime() - 30 * DAY) } }).sort({ createdAt: 1 }).toArray(),
  ]);
  const todayKey = dayKey(civil(now));
  const habits = recurring.map((t) => ({
    t,
    thisWeek: t.completions.filter((c) => c >= wk).length,
    streak: streak(scheduledDaysBack(t, now), new Set(t.completions.map((c) => dayKey(civil(c)))), todayKey),
  }));
  const habitDone = habits.reduce((n, h) => n + h.thisWeek, 0);

  return (
    <>
      <p className="mb-6 text-sm text-gray-500">
        Week of {fmtDate(wk)}–{fmtDate(addDays(weekStart(now), 6))} · {doneOnce.length} tasks and {habitDone} habit check-ins done
      </p>
      <Block title="Done this week" count={doneOnce.length} empty="Nothing finished yet this week.">
        {doneOnce.map((t) => <li key={String(t._id)}>✓ {t.title}</li>)}
      </Block>
      <Block title="Habits (last 12 weeks)" count={habits.length} empty="No recurring tasks.">
        {habits.map(({ t, thisWeek, streak: s }) => (
          <li key={String(t._id)}>{t.title} <span className="text-gray-500">· {fmtRepeat(t.repeat)} · {thisWeek}× this week{s ? ` · 🔥 ${s}` : ""}</span>
            <Heatmap t={t} now={now} /></li>
        ))}
      </Block>
      <Block title="Slipped (overdue)" count={slipped.length} empty="Nothing overdue. 🎉">
        {slipped.map((t) => <li key={String(t._id)}>{t.title} <span className="text-red-600">· {fmtDue(t, now)}</span></li>)}
      </Block>
      <Block title="Goals not touched in 7+ days" count={staleGoals.length} empty="All goals updated recently.">
        {staleGoals.map((g) => <li key={String(g._id)}>{g.title} <span className="text-gray-500">· {g.progress}% · last {fmtDate(g.updatedAt)}</span></li>)}
      </Block>
      <Block title="Ideas waiting in New for 30+ days" count={waitingIdeas.length} empty="No old ideas waiting.">
        {waitingIdeas.map((i) => <li key={String(i._id)} className="truncate">{i.text} <span className="text-gray-500">· {fmtDate(i.createdAt)}</span></li>)}
      </Block>
    </>
  );
}

export default function ReviewPage() {
  return (
    <>
      <h1 className="mb-2 text-2xl font-semibold">Weekly review</h1>
      <Suspense fallback={<p className="text-gray-400">Loading…</p>}><Review /></Suspense>
    </>
  );
}
