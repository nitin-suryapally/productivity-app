"use client";
import { useEffect, useRef, useState } from "react";
import { saveDiary } from "@/app/actions";
import { VoiceButton } from "./VoiceButton";

// Autosaves 1s after typing stops, and on blur, so an entry is never lost by navigating away.
export function DiaryEditor({ day, text, label, isToday }: { day: string; text: string; label: string; isToday: boolean }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const [status, setStatus] = useState<"saved" | "unsaved" | "saving" | "error">("saved");

  useEffect(() => {
    const el = ref.current!;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let saved = text, dirty = false;
    const save = async () => {
      clearTimeout(timer);
      if (el.value === saved) return;
      const value = el.value;
      setStatus("saving");
      try {
        await saveDiary(day, value);
        saved = value;
        dirty = el.value !== saved;
        setStatus(dirty ? "unsaved" : "saved");
      } catch {
        setStatus("error");
      }
    };
    const onInput = () => { dirty = true; setStatus("unsaved"); clearTimeout(timer); timer = setTimeout(save, 1000); };
    const warn = (e: BeforeUnloadEvent) => { if (dirty) e.preventDefault(); };
    el.addEventListener("input", onInput);
    el.addEventListener("blur", save);
    window.addEventListener("beforeunload", warn);
    return () => {
      el.removeEventListener("input", onInput);
      el.removeEventListener("blur", save);
      window.removeEventListener("beforeunload", warn);
      if (dirty) save(); // leaving the page/day mid-typing: flush now
    };
  }, [day, text]);

  return (
    <div className="space-y-2">
      <label htmlFor="diary-text" className="sr-only">Diary entry for {label}</label>
      <textarea id="diary-text" ref={ref} defaultValue={text} rows={14} maxLength={100_000}
        placeholder={isToday ? "How was today?" : "What happened this day?"} className="w-full rounded border px-3 py-2 leading-relaxed" />
      <div className="flex items-center gap-3 text-sm">
        <VoiceButton target="diary-text" />
        <span role="status" className={status === "error" ? "text-red-600" : "text-gray-500"}>
          {{ saved: "Saved", unsaved: "Unsaved…", saving: "Saving…", error: "Couldn't save. Keep this tab open and try again." }[status]}
        </span>
      </div>
    </div>
  );
}
