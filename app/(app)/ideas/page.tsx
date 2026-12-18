import { Suspense } from "react";
import Link from "next/link";
import type { Filter } from "mongodb";
import { ideas } from "@/lib/db";
import { usedTags } from "@/lib/queries";
import { addIdea, deleteIdea } from "@/app/actions";
import { fmtDate } from "@/lib/format";
import { IDEA_STATUSES, type Idea } from "@/lib/types";
import { TagChips } from "@/components/TagChips";
import { VoiceButton } from "@/components/VoiceButton";
import { IdeaStatus } from "@/components/IdeaStatus";
import { ConfirmButton } from "@/components/ConfirmButton";

type SP = Promise<{ [k: string]: string | string[] | undefined }>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const short = (s: string) => { s = s.replace(/\s+/g, " ").trim(); return s.length > 40 ? s.slice(0, 40).trimEnd() + "…" : s; };
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

async function Chips() {
  return <TagChips tags={await usedTags("ideas")} target="idea-text" />;
}

async function IdeaList({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const q = one(sp.q).slice(0, 100), tag = one(sp.tag);
  const filter: Filter<Idea> = {};
  if (q) filter.text = { $regex: escapeRe(q), $options: "i" };
  if (tag) filter.tags = tag;
  const [list, tags] = await Promise.all([
    (await ideas()).find(filter).sort({ updatedAt: -1 }).limit(500).toArray(),
    usedTags("ideas"),
  ]);
  return (
    <>
      <form className="mb-3 flex gap-2" role="search">
        <label htmlFor="idea-q" className="sr-only">Search ideas</label>
        <input id="idea-q" name="q" defaultValue={q} placeholder="Search ideas" className="flex-1 rounded border px-3 py-1.5 text-sm" />
        {tag && <input type="hidden" name="tag" value={tag} />}
        <button className="rounded bg-gray-100 px-3 text-sm hover:bg-gray-200">Search</button>
      </form>
      <div className="mb-6 flex flex-wrap gap-1 text-xs">
        {tags.map((t) => {
          const p = new URLSearchParams({ ...(q && { q }), ...(tag !== t && { tag: t }) });
          return <Link key={t} href={`/ideas?${p}`} className={`rounded px-2 py-0.5 ${tag === t ? "bg-black text-white" : "bg-gray-100 hover:bg-gray-200"}`}>#{t}</Link>;
        })}
      </div>
      {!list.length && <p className="text-gray-500">No ideas{q || tag ? " match" : " yet"}.</p>}
      {IDEA_STATUSES.map((status) => {
        const group = list.filter((i) => i.status === status);
        if (!group.length) return null;
        return (
          <section key={status} className="mb-6">
            <h2 className="mb-1 text-sm font-semibold capitalize text-gray-500">{status} <span className="font-normal">{group.length}</span></h2>
            <ul className="divide-y">
              {group.map((i) => (
                <li key={String(i._id)} className="flex items-start gap-3 py-2">
                  <p className="min-w-0 flex-1 whitespace-pre-wrap break-words">{i.text}</p>
                  <span className="shrink-0 text-xs text-gray-400">{fmtDate(i.createdAt)}</span>
                  <IdeaStatus id={String(i._id)} status={i.status} label={short(i.text)} />
                  <form action={deleteIdea}>
                    <input type="hidden" name="id" value={String(i._id)} />
                    <ConfirmButton message={`Delete idea "${short(i.text)}"?`} aria-label={`Delete idea "${short(i.text)}"`}
                      className="text-gray-300 hover:text-red-600 focus:text-red-600">✕</ConfirmButton>
                  </form>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </>
  );
}

export default function IdeasPage({ searchParams }: { searchParams: SP }) {
  return (
    <>
      <h1 className="mb-4 text-2xl font-semibold">Ideas</h1>
      <form action={addIdea} className="mb-6 space-y-2">
        <label htmlFor="idea-text" className="sr-only">New idea</label>
        <textarea id="idea-text" name="text" required rows={3} maxLength={10000}
          placeholder="Video idea: how I plan my week #content" className="w-full rounded border px-3 py-2" />
        <div className="flex items-center gap-2">
          <button className="rounded bg-black px-4 py-2 text-white">Save idea</button>
          <VoiceButton target="idea-text" />
        </div>
        <Suspense><Chips /></Suspense>
      </form>
      <Suspense fallback={<p className="text-gray-400">Loading…</p>}><IdeaList searchParams={searchParams} /></Suspense>
    </>
  );
}
