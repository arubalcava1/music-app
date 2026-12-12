"use client";

import Link from "next/link";
import { liveStreak, useTraining } from "@/lib/store/training";
import { MODES, MODE_LIST } from "./modes";

export function TrainHub() {
  const { modes, lastDay, streak } = useTraining();
  const days = liveStreak(lastDay, streak);
  const total = Object.values(modes).reduce((a, m) => a + m.answered, 0);
  return (
    <>
      <div className="glass mb-8 flex flex-wrap gap-8 rounded-[20px] border border-line-2 bg-paper-3 px-7 py-6">
        <Figure value={days ? `${days}` : "–"} label={days === 1 ? "day streak" : "day streak"} />
        <Figure value={total ? String(total) : "–"} label="answers so far" />
        <p className="ml-auto max-w-sm self-center text-sm leading-relaxed text-muted">Progress is saved in this browser. Short, daily sessions beat long, rare ones.</p>
      </div>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-3">
        {MODE_LIST.map((id, i) => {
          const m = MODES[id];
          const s = modes[id];
          return (
            <Link key={id} href={`/train/${id}`} className="group flex flex-col gap-3.5 rounded-[20px] border border-line-2 p-7 text-ink transition-colors hover:border-ink hover:bg-paper-3">
              <span className="font-mono text-xs text-brass-ink">0{i + 1}</span>
              <span className="font-display text-[34px] leading-none">{m.title}</span>
              <span className="text-[15px] leading-relaxed text-ink-2">{m.blurb}</span>
              <span className="mt-auto flex items-center justify-between pt-3 font-mono text-xs text-muted">
                <span>{s ? `${Math.round((s.correct / Math.max(1, s.answered)) * 100)}% · ${s.sessions} session${s.sessions === 1 ? "" : "s"}` : "Not started"}</span>
                <span className="font-sans text-sm font-medium text-ink transition-transform group-hover:translate-x-1">Start →</span>
              </span>
            </Link>
          );
        })}
      </div>
    </>
  );
}

function Figure({ value, label }: { value: string; label: string }) {
  return (
    <div>
      <div className="font-display text-[44px] leading-none tabular">{value}</div>
      <div className="mt-1.5 text-xs text-muted">{label}</div>
    </div>
  );
}
