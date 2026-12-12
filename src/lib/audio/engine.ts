import { create } from "zustand";

type ToneModule = typeof import("tone");

/**
 * Fretwork audio engine.
 * - Tone.js is loaded lazily on the first user gesture (keeps it out of the initial bundle).
 * - Real acoustic guitar samples (every third semitone, pitch-shifted in between).
 * - Until the samples arrive, a plucked-string synth answers instantly so nothing is ever silent.
 * - We own the AudioContext. Browsers only let it start inside an activating gesture (pointerup,
 *   touchend, click, keydown; a finger's pointerdown does NOT count), so unlockAudio() is called
 *   synchronously from those events and before every sound, and nothing ever waits on it.
 */

const SAMPLE_NOTES = ["E2", "G2", "A#2", "C#3", "E3", "G3", "A#3", "C#4", "E4", "G4", "A#4", "C#5"];
const fileFor = (n: string) => n.replace("#", "s") + ".mp3";

export const useAudioStatus = create<{ status: "idle" | "loading" | "ready" | "error" }>(() => ({ status: "idle" }));

let Tone: ToneModule | null = null;
let sampler: import("tone").Sampler | null = null;
let samplerReady = false;
let plucks: import("tone").PluckSynth[] = [];
let pluckIdx = 0;
let drone: { stop: () => void } | null = null;
let booting: Promise<void> | null = null;
let volumeDb = -4;
let ctx: AudioContext | null = null;
let silentPlayed = false;

/** The one AudioContext the whole app uses (created on demand, synchronously). */
export function getAudioContext(): AudioContext | null {
  if (ctx || typeof window === "undefined") return ctx;
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  ctx = new Ctor({ latencyHint: "interactive" });
  return ctx;
}

export function audioRunning() {
  return ctx?.state === "running";
}

/**
 * Start (or restart) audio. Synchronous and cheap: call it inside any user gesture handler.
 * Safe to call repeatedly; it only does work while the context isn't running.
 */
export function unlockAudio() {
  const c = getAudioContext();
  if (!c) return;
  try {
    // iOS 17+: play through the silent switch, like a music app
    const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
    if (session && session.type !== "playback") session.type = "playback";
  } catch {}
  if (c.state !== "running") void c.resume().catch(() => {});
  if (!silentPlayed) {
    // a one-sample silent buffer started inside the gesture fully unlocks older iOS
    silentPlayed = true;
    try {
      const src = c.createBufferSource();
      src.buffer = c.createBuffer(1, 1, 22050);
      src.connect(c.destination);
      src.start(0);
    } catch {}
  }
}

const SAMPLE_BASE = "/samples/guitar-acoustic/";
let samplesSettled: () => void = () => {};
const samplesLoaded = new Promise<void>((resolve) => (samplesSettled = resolve));
let prefetched = false;

/**
 * Warm the HTTP cache with the guitar samples while the page is idle.
 * Plain fetches only: no AudioContext is created, so browsers don't warn about autoplay.
 * When the first tap builds the sampler, the files come from cache and decode almost at once.
 */
export function prefetchSamples() {
  if (prefetched || typeof window === "undefined") return;
  prefetched = true;
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  if (conn?.saveData) return;
  for (const n of SAMPLE_NOTES) {
    void fetch(SAMPLE_BASE + fileFor(n), { priority: "low" } as RequestInit).catch(() => {});
  }
}

/** Resolve when the samples are ready, or after `maxMs`, whichever comes first. */
function waitForSamples(maxMs = 900): Promise<void> {
  if (samplerReady) return Promise.resolve();
  return Promise.race([samplesLoaded, new Promise<void>((r) => setTimeout(r, maxMs))]);
}

export function ensureAudio(): Promise<void> {
  if (booting) return booting;
  useAudioStatus.setState({ status: "loading" });
  booting = (async () => {
    const T = await import("tone");
    const c = getAudioContext();
    if (c) T.setContext(c);
    Tone = T;
    // No `await T.start()`: outside a gesture it can hang forever. unlockAudio() resumes the context.
    const limiter = new T.Limiter(-1).toDestination();
    const reverb = new T.Reverb({ decay: 2.2, preDelay: 0.01, wet: 0.13 }).connect(limiter);
    const bus = new T.Gain(1).connect(reverb);
    T.getDestination().volume.value = volumeDb;

    sampler = new T.Sampler({
      urls: Object.fromEntries(SAMPLE_NOTES.map((n) => [n, fileFor(n)])),
      baseUrl: SAMPLE_BASE,
      release: 1.4,
      onload: () => {
        samplerReady = true;
        useAudioStatus.setState({ status: "ready" });
        samplesSettled();
      },
      onerror: () => {
        useAudioStatus.setState({ status: "error" });
        samplesSettled();
      },
    }).connect(bus);

    // Fallback voice for slow first visits: kept gentle so it can't clip into the limiter.
    const fallbackGain = new T.Gain(0.5).connect(bus);
    plucks = Array.from({ length: 8 }, () => new T.PluckSynth({ attackNoise: 0.5, dampening: 3600, resonance: 0.94 }).connect(fallbackGain));

    await reverb.ready;
  })();
  return booting;
}

/** Boot audio, then give the real samples a short head start before the first note. */
async function ready() {
  unlockAudio();
  await ensureAudio();
  await waitForSamples();
}

/** Call from any pointer/keyboard handler; never blocks. */
export function warmUp() {
  void ensureAudio().catch(() => useAudioStatus.setState({ status: "error" }));
}

export function setVolume(linear: number) {
  volumeDb = linear <= 0 ? -60 : 20 * Math.log10(linear) - 4;
  if (Tone) Tone.getDestination().volume.rampTo(volumeDb, 0.05);
}

function voice(midi: number, time: number, velocity: number, duration: number) {
  if (!Tone) return;
  if (samplerReady && sampler) {
    sampler.triggerAttackRelease(Tone.Frequency(midi, "midi").toFrequency(), duration, time, velocity);
  } else {
    const p = plucks[pluckIdx++ % plucks.length];
    p.triggerAttack(Tone.Frequency(midi, "midi").toFrequency(), time);
  }
}

export type PlayOptions = { delay?: number; velocity?: number; duration?: number };

export async function playNote(midi: number, opts: PlayOptions = {}) {
  unlockAudio(); // must run before the first await, while we're still inside the gesture
  await ready();
  const t = Tone!.now() + 0.01 + (opts.delay ?? 0);
  voice(midi, t, opts.velocity ?? 0.85, opts.duration ?? 2.6);
}

/** Strum: strings fire in order with a small human stagger. */
export async function strum(midis: number[], opts: { direction?: "down" | "up"; gap?: number; velocity?: number; delay?: number } = {}) {
  unlockAudio();
  await ready();
  const order = opts.direction === "up" ? [...midis].reverse() : midis;
  const gap = opts.gap ?? 0.024;
  const t0 = Tone!.now() + 0.01 + (opts.delay ?? 0);
  order.forEach((m, i) => {
    const jitter = (Math.random() - 0.5) * 0.006;
    const vel = (opts.velocity ?? 0.85) * (opts.direction === "up" ? 0.8 : 1) * (0.92 + Math.random() * 0.08);
    voice(m, t0 + i * gap + jitter, vel, 2.8);
  });
}

/**
 * Play notes one after another. `onStep(i)` fires in sync for UI highlights.
 * Returns a cancel function.
 */
export function playSequence(midis: number[], opts: { gap?: number; velocity?: number; onStep?: (i: number) => void; onDone?: () => void } = {}) {
  const gap = opts.gap ?? 0.28;
  const timers: ReturnType<typeof setTimeout>[] = [];
  let cancelled = false;
  unlockAudio();
  void ready().then(() => {
    if (cancelled) return;
    const t0 = Tone!.now() + 0.05;
    midis.forEach((m, i) => {
      voice(m, t0 + i * gap, opts.velocity ?? 0.8, 1.6);
      timers.push(setTimeout(() => opts.onStep?.(i), 50 + i * gap * 1000));
    });
    timers.push(setTimeout(() => opts.onDone?.(), 50 + midis.length * gap * 1000 + 200));
  });
  return () => {
    cancelled = true;
    timers.forEach(clearTimeout);
  };
}

/** A soft sustained root for practising scales against. */
export async function startDrone(midi: number) {
  unlockAudio();
  await ensureAudio();
  stopDrone();
  const T = Tone!;
  const filter = new T.Filter(800, "lowpass").toDestination();
  const gain = new T.Gain(0).connect(filter);
  const oscs = [
    new T.Oscillator(T.Frequency(midi, "midi").toFrequency(), "triangle"),
    new T.Oscillator(T.Frequency(midi - 12, "midi").toFrequency(), "sine"),
    new T.Oscillator(T.Frequency(midi + 7, "midi").toFrequency(), "sine"),
  ];
  oscs.forEach((o, i) => {
    o.volume.value = i === 2 ? -14 : -4;
    o.connect(gain).start();
  });
  gain.gain.rampTo(0.12, 0.8);
  drone = {
    stop: () => {
      gain.gain.rampTo(0, 0.5);
      setTimeout(() => {
        oscs.forEach((o) => o.stop().dispose());
        gain.dispose();
        filter.dispose();
      }, 700);
    },
  };
}

export function stopDrone() {
  drone?.stop();
  drone = null;
}

export function isDroning() {
  return drone !== null;
}
