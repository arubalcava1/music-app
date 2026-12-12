"use client";

import Link from "next/link";
import { liveStreak, useTraining } from "@/lib/store/training";

export function TodayCard() {
  const { lastDay, streak, modes } = useTraining();
  const days = liveStreak(lastDay, streak);
  const strings = modes.strings;
  const accuracy = strings && strings.answered ? Math.round((strings.correct / strings.answered) * 100) : null;
  return (
    <div className="flex flex-[2_1_520px] flex-col gap-[18px] slab rounded-[20px] bg-slab p-8 text-slab-ink md:p-11">
      <p className="text-xs font-semibold uppercase leading-none tracking-[0.16em] text-brass-light">Today&apos;s practice</p>
      <h2 className="font-display text-[44px] font-[350] leading-[1.02] tracking-[-0.03em] md:text-[52px]">Name the open string.</h2>
      <p className="text-base text-slab-muted">
        Ten rounds · about three minutes
        {days > 0 && ` · ${days}-day streak`}
        {accuracy !== null && ` · ${accuracy}% so far`}
      </p>
      <div className="flex flex-wrap gap-2" aria-hidden>
        {["E", "A", "D", "G", "B", "e"].map((s) => (
          <span key={s} className="flex h-11 w-11 items-center justify-center rounded-full border border-slab-dim font-display text-base">
            {s}
          </span>
        ))}
      </div>
      <div>
        <Link href="/train/strings" className="mt-2 inline-block metal rounded-full bg-brass-light px-[22px] py-[15px] text-[15px] font-semibold leading-none text-on-brass transition-transform hover:-translate-y-0.5">
          {lastDay ? "Keep going" : "Begin session"}
        </Link>
      </div>
    </div>
  );
}
