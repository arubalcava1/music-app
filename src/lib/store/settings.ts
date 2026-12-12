"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { STANDARD, TUNING_BY_ID, type Tuning } from "../guitar/tunings";

export type LabelMode = "names" | "intervals" | "degrees" | "none";

type Settings = {
  tuningId: string;
  capo: number;
  leftHanded: boolean;
  labels: LabelMode;
  volume: number;
  set: (patch: Partial<Omit<Settings, "set">>) => void;
};

/**
 * Instrument settings, persisted per browser.
 * skipHydration: the server always renders standard tuning; <SettingsHydrator/> loads saved values after mount.
 */
export const useSettings = create<Settings>()(
  persist(
    (set) => ({
      tuningId: "standard",
      capo: 0,
      leftHanded: false,
      labels: "names",
      volume: 0.8,
      set: (patch) => set(patch),
    }),
    { name: "fretwork-settings", skipHydration: true, version: 1 },
  ),
);

export function useTuning(): Tuning {
  const id = useSettings((s) => s.tuningId);
  return TUNING_BY_ID[id] ?? STANDARD;
}
