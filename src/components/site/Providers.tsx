"use client";

import { useEffect } from "react";
import { useSettings } from "@/lib/store/settings";
import { useTraining } from "@/lib/store/training";
import { setVolume, warmUp } from "@/lib/audio/engine";

/**
 * Client-only wiring:
 * - restores saved settings and training stats after hydration (server always renders defaults)
 * - starts loading the guitar on the first interaction, so the first pluck is instant
 * - keeps the engine volume in sync
 */
export function Providers() {
  const volume = useSettings((s) => s.volume);

  useEffect(() => {
    void useSettings.persist.rehydrate();
    void useTraining.persist.rehydrate();
    const first = () => warmUp();
    window.addEventListener("pointerdown", first, { once: true });
    window.addEventListener("keydown", first, { once: true });
    return () => {
      window.removeEventListener("pointerdown", first);
      window.removeEventListener("keydown", first);
    };
  }, []);

  useEffect(() => setVolume(volume), [volume]);
  return null;
}
