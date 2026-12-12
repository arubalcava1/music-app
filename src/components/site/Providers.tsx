"use client";

import { useEffect } from "react";
import { useSettings } from "@/lib/store/settings";
import { useTraining } from "@/lib/store/training";
import { audioRunning, prefetchSamples, setVolume, suspendForBackground, unlockAudio, warmUp } from "@/lib/audio/engine";
import { initTheme } from "@/lib/theme";

/**
 * Client-only wiring:
 * - restores saved settings and training stats after hydration (server always renders defaults)
 * - prefetches the guitar samples at idle and starts loading the audio engine on the first touch
 * - unlocks audio on gestures browsers accept for that (finger lift, click, key), and again after
 *   interruptions such as a phone call or a locked screen
 * - stops all sound when the page is hidden (the next tap rebuilds the engine cleanly)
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
    // A finger's pointerdown can't start audio; these can. Cheap no-op once audio is running.
    const unlock = () => {
      if (!audioRunning()) unlockAudio();
    };
    const GESTURES = ["pointerup", "touchend", "click", "keydown"] as const;
    const opts = { capture: true, passive: true };
    GESTURES.forEach((ev) => window.addEventListener(ev, unlock, opts));
    // Leaving the page (app switch, lock screen, tab switch): stop ringing notes and drop the context.
    // Phones throttle hidden pages, which makes sound crackle, and can leave the context broken.
    const onVisibility = () => {
      if (document.hidden) suspendForBackground();
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", suspendForBackground);
    // fetch the guitar samples while the page is idle, so the first pluck is the real guitar
    const idle = window.requestIdleCallback
      ? window.requestIdleCallback(() => prefetchSamples(), { timeout: 3000 })
      : window.setTimeout(prefetchSamples, 1500);
    return () => {
      window.removeEventListener("pointerdown", first);
      window.removeEventListener("keydown", first);
      GESTURES.forEach((ev) => window.removeEventListener(ev, unlock, opts));
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", suspendForBackground);
      if (window.cancelIdleCallback) window.cancelIdleCallback(idle);
      else window.clearTimeout(idle);
    };
  }, []);

  useEffect(() => initTheme(), []);
  useEffect(() => setVolume(volume), [volume]);
  return null;
}
