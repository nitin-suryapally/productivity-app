"use client";

/** Tags you've used before; click to append "#tag" to the input with id `target`. Keeps #app vs #apps from drifting. */
export function TagChips({ tags, target }: { tags: string[]; target: string }) {
  if (!tags.length) return null;
  const add = (tag: string) => {
    const el = document.getElementById(target) as HTMLInputElement | HTMLTextAreaElement | null;
    if (!el || new RegExp(`(^|\\s)#${tag}(\\s|$)`).test(el.value)) return;
    el.value = `${el.value.trimEnd()} #${tag} `.trimStart();
    el.focus();
  };
  return (
    <div className="flex flex-wrap gap-1 text-xs">
      {tags.map((t) => (
        <button key={t} type="button" onClick={() => add(t)} className="rounded bg-gray-100 px-2 py-0.5 text-blue-700 hover:bg-gray-200">
          #{t}
        </button>
      ))}
    </div>
  );
}
