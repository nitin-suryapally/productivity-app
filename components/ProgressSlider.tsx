"use client";
import { useState } from "react";

/** Goal progress slider whose % label follows the thumb before Save. */
export function ProgressSlider({ value }: { value: number }) {
  const [v, setV] = useState(value);
  return (
    <>
      <input type="range" name="progress" min={0} max={100} step={5} value={v} onChange={(e) => setV(Number(e.target.value))} className="flex-1" />
      <output className="w-10 text-right">{v}%</output>
    </>
  );
}
