"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export type ItemStat = { a: number; c: number };
export type ModeStats = { sessions: number; answered: number; correct: number; items: Record<string, ItemStat> };

type Training = {
  modes: Record<string, ModeStats>;
  lastDay: string | null;
  streak: number;
  record: (mode: string, results: { item: string; correct: boolean }[]) => void;
};

const today = () => new Date().toISOString().slice(0, 10);
const dayDiff = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);

export const useTraining = create<Training>()(
  persist(
    (set, get) => ({
      modes: {},
      lastDay: null,
      streak: 0,
      record: (mode, results) => {
        const prev = get().modes[mode] ?? { sessions: 0, answered: 0, correct: 0, items: {} };
        const items = { ...prev.items };
        for (const r of results) {
          const it = items[r.item] ?? { a: 0, c: 0 };
          items[r.item] = { a: it.a + 1, c: it.c + (r.correct ? 1 : 0) };
        }
        const d = today();
        const last = get().lastDay;
        const streak = last === d ? get().streak : last && dayDiff(last, d) === 1 ? get().streak + 1 : 1;
        set({
          modes: {
            ...get().modes,
            [mode]: {
              sessions: prev.sessions + 1,
              answered: prev.answered + results.length,
              correct: prev.correct + results.filter((r) => r.correct).length,
              items,
            },
          },
          lastDay: d,
          streak,
        });
      },
    }),
    { name: "fretwork-training", skipHydration: true, version: 1 },
  ),
);

/** Streak is only "live" if you practised today or yesterday. */
export function liveStreak(lastDay: string | null, streak: number) {
  if (!lastDay) return 0;
  return dayDiff(lastDay, today()) <= 1 ? streak : 0;
}

/** Leitner-style weight: items you miss come up more often. */
export function weightFor(stat: ItemStat | undefined, sessionMisses: number) {
  const lifetimeMissRate = stat && stat.a ? 1 - stat.c / stat.a : 0.5;
  return 1 + lifetimeMissRate * 2 + sessionMisses * 2;
}
