"use client";
import { setIdeaStatus } from "@/app/actions";
import { IDEA_STATUSES, type IdeaStatus as S } from "@/lib/types";

export function IdeaStatus({ id, status, label }: { id: string; status: S; label: string }) {
  return (
    <select aria-label={`Status of "${label}"`} defaultValue={status} onChange={(e) => setIdeaStatus(id, e.target.value as S)}
      className="rounded border px-1 py-0.5 text-xs">
      {IDEA_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
    </select>
  );
}
