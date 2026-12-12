"use client";

import { useEffect, useRef, useState } from "react";
import { useSettings, useTuning, type LabelMode } from "@/lib/store/settings";
import { TUNINGS, tuningLabel } from "@/lib/guitar/tunings";
import { useAudioStatus } from "@/lib/audio/engine";
import { setTheme, useTheme, type ThemePref } from "@/lib/theme";

const LABELS: { id: LabelMode; name: string }[] = [
  { id: "names", name: "Notes" },
  { id: "intervals", name: "Intervals" },
  { id: "degrees", name: "Degrees" },
  { id: "none", name: "Off" },
];

const THEMES: { id: ThemePref; name: string }[] = [
  { id: "light", name: "Light" },
  { id: "dark", name: "Dark" },
  { id: "system", name: "System" },
];

/** The ⚙ instrument panel: appearance, tuning, capo, labels, handedness, volume. */
export function InstrumentMenu({ compact = false }: { compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const tuning = useTuning();
  const s = useSettings();
  const audio = useAudioStatus((a) => a.status);
  const theme = useTheme((t) => t.pref);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const summary = `${tuning.id === "standard" ? "EADGBE" : tuning.name} · Capo ${s.capo}`;

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={`Instrument settings: ${tuning.name} tuning, capo ${s.capo}`}
        onClick={() => setOpen((o) => !o)}
        className="flex h-11 items-center gap-2.5 rounded-xl border border-line px-3.5 font-mono text-[13px] font-medium text-ink transition-colors hover:bg-paper-2"
      >
        <SlidersIcon />
        {!compact && <span className="hidden lg:inline">{summary}</span>}
      </button>
      {open && (
        <div
          role="dialog"
          aria-label="Instrument settings"
          className="pop rise absolute right-0 top-[calc(100%+10px)] z-40 w-[340px] max-w-[calc(100vw-24px)] rounded-2xl border border-line-2 bg-paper-3 p-5 shadow-[0_30px_60px_-20px_rgba(28,26,23,.35)]"
        >
          <Label>Appearance</Label>
          <div role="group" aria-label="Appearance" className="mb-5 flex rounded-full bg-paper-2 p-1">
            {THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                aria-pressed={theme === t.id}
                onClick={() => setTheme(t.id)}
                className={`flex-1 rounded-full py-2 text-[13px] font-medium ${theme === t.id ? "seg-on bg-paper-3 shadow-sm" : "text-ink-2 hover:text-ink"}`}
              >
                {t.name}
              </button>
            ))}
          </div>

          <Label>Tuning</Label>
          <div className="grid grid-cols-2 gap-1.5">
            {TUNINGS.map((t) => (
              <button
                key={t.id}
                type="button"
                aria-pressed={t.id === tuning.id}
                onClick={() => s.set({ tuningId: t.id })}
                className={`rounded-xl border px-3 py-2.5 text-left transition-colors ${t.id === tuning.id ? "border-ink bg-ink text-paper dark:border-brass dark:bg-paper-2 dark:text-ink" : "border-line hover:bg-paper-2"}`}
              >
                <span className="block text-[13px] font-medium">{t.name}</span>
                <span className={`block font-mono text-[11px] ${t.id === tuning.id ? "text-paper/70 dark:text-brass-ink" : "text-muted"}`}>{tuningLabel(t)}</span>
              </button>
            ))}
          </div>

          <div className="mt-5 flex items-center justify-between">
            <Label className="mb-0">Capo</Label>
            <div className="flex items-center rounded-full border border-line">
              <button type="button" aria-label="Capo down" onClick={() => s.set({ capo: Math.max(0, s.capo - 1) })} className="h-9 w-9 rounded-full text-lg hover:bg-paper-2">
                −
              </button>
              <span className="w-16 text-center font-mono text-sm tabular" aria-live="polite">
                {s.capo === 0 ? "None" : `Fret ${s.capo}`}
              </span>
              <button type="button" aria-label="Capo up" onClick={() => s.set({ capo: Math.min(9, s.capo + 1) })} className="h-9 w-9 rounded-full text-lg hover:bg-paper-2">
                +
              </button>
            </div>
          </div>

          <Label className="mt-5">Note labels</Label>
          <div className="flex rounded-full bg-paper-2 p-1">
            {LABELS.map((l) => (
              <button
                key={l.id}
                type="button"
                aria-pressed={s.labels === l.id}
                onClick={() => s.set({ labels: l.id })}
                className={`flex-1 rounded-full py-2 text-[13px] font-medium ${s.labels === l.id ? "seg-on bg-paper-3 shadow-sm" : ""}`}
              >
                {l.name}
              </button>
            ))}
          </div>

          <div className="mt-5 flex items-center justify-between">
            <Label className="mb-0">Left-handed neck</Label>
            <Toggle on={s.leftHanded} onChange={(v) => s.set({ leftHanded: v })} label="Left-handed neck" />
          </div>

          <div className="mt-5">
            <div className="flex items-center justify-between">
              <Label className="mb-0">Volume</Label>
              <span className="font-mono text-[11px] text-muted">{audio === "ready" ? "Acoustic samples loaded" : audio === "loading" ? "Loading guitar…" : "Steel-string acoustic"}</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={s.volume}
              aria-label="Volume"
              onChange={(e) => s.set({ volume: Number(e.target.value) })}
              className="mt-2 w-full accent-brass"
            />
          </div>
        </div>
      )}
    </div>
  );
}

function Label({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <p className={`mb-2.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted ${className}`}>{children}</p>;
}

export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={`relative h-6 w-11 rounded-full transition-colors ${on ? "bg-fifth" : "bg-switch-off"}`}
    >
      <span className={`absolute top-1 h-4 w-4 rounded-full bg-white transition-[left] duration-200 ${on ? "left-6" : "left-1"}`} />
    </button>
  );
}

function SlidersIcon() {
  return (
    <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
      <path d="M4 6h16M4 10h16M4 14h16M4 18h16" />
      <circle cx="9" cy="10" r="2" className="fill-paper" />
      <circle cx="15" cy="18" r="2" className="fill-paper" />
    </svg>
  );
}
