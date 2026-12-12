"use client";

import { useEffect } from "react";
import { useSettings } from "@/lib/store/settings";
import { useTraining } from "@/lib/store/training";
import { prefetchSamples, setVolume, warmUp } from "@/lib/audio/engine";
import { initTheme } from "@/lib/theme";

/**
 * Client-only wiring:
 * - restores saved settings and training stats after hydration (server always renders defaults)
 * - prefetches the guitar samples at idle and starts the audio engine on the first interaction
 * - keeps the engine volume in sync
 * - loads the saved colour theme and follows the OS while it is "system"
 */
export function Providers() {
  const volume = useSettings((s) => s.volume);

  useEffect(() => {
    void useSettings.persist.rehydrate();
    void useTraining.persist.rehydrate();
    const first = () => warmUp();
    window.addEventListener("pointerdown", first, { once: true });
    window.addEventListener("keydown", first, { once: true });
    // fetch the guitar samples while the page is idle, so the first pluck is the real guitar
    const idle = window.requestIdleCallback
      ? window.requestIdleCallback(() => prefetchSamples(), { timeout: 3000 })
      : window.setTimeout(prefetchSamples, 1500);
    return () => {
      window.removeEventListener("pointerdown", first);
      window.removeEventListener("keydown", first);
      if (window.cancelIdleCallback) window.cancelIdleCallback(idle);
      else window.clearTimeout(idle);
    };
  }, []);

  useEffect(() => initTheme(), []);
  useEffect(() => setVolume(volume), [volume]);
  return null;
}
