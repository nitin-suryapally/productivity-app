"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

// Chrome/Edge only. Audio is sent to the browser vendor's speech service; nothing is stored.
type Rec = { lang: string; continuous: boolean; interimResults: boolean; start(): void; stop(): void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onend: (() => void) | null; onerror: ((e: { error: string }) => void) | null };
type RecCtor = new () => Rec;

const noSubscribe = () => () => {};
const hasSpeech = () => "SpeechRecognition" in window || "webkitSpeechRecognition" in window;

export function VoiceButton({ target }: { target: string }) {
  // false on the server, real answer in the browser, with no hydration mismatch
  const supported = useSyncExternalStore(noSubscribe, hasSpeech, () => false);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState("");
  const rec = useRef<Rec | null>(null);

  useEffect(() => () => rec.current?.stop(), []);
  if (!supported) return null;

  function start() {
    const w = window as unknown as { SpeechRecognition?: RecCtor; webkitSpeechRecognition?: RecCtor };
    const el = document.getElementById(target) as HTMLTextAreaElement | null;
    if (!el) return;
    const r = new (w.SpeechRecognition ?? w.webkitSpeechRecognition)!();
    r.lang = navigator.language;
    r.continuous = true;
    r.interimResults = true;
    const before = el.value ? el.value.trimEnd() + " " : "";
    let finalText = "";
    r.onresult = (e) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        if (res.isFinal) finalText += res[0].transcript;
        else interim += res[0].transcript;
      }
      el.value = before + finalText + interim;
      el.dispatchEvent(new Event("input", { bubbles: true })); // lets autosaving editors notice dictated text
    };
    r.onerror = (e) => setError(e.error === "not-allowed" ? "Microphone access was blocked." : `Voice error: ${e.error}`);
    r.onend = () => setListening(false);
    rec.current = r;
    setError("");
    r.start();
    setListening(true);
  }

  return (
    <span className="inline-flex items-center gap-2">
      <button type="button" onClick={() => (listening ? rec.current?.stop() : start())}
        aria-pressed={listening} aria-label={listening ? "Stop dictation" : "Start dictation"}
        className={`rounded px-3 py-2 ${listening ? "animate-pulse bg-red-600 text-[#fff]" : "bg-gray-100 hover:bg-gray-200"}`}>
        {listening ? "■ Stop" : "🎤"}
      </button>
      {error && <span role="alert" className="text-xs text-red-600">{error}</span>}
    </span>
  );
}
