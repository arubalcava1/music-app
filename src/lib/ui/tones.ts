import type { ToneRole } from "../theory/notes";

export type DotTone = ToneRole | "open" | "ghost" | "mute" | "good" | "bad";

/**
 * Background / text colour per tone, as CSS variables so both themes share one source (globals.css).
 * Brass gets ink text: white on brass fails contrast.
 */
export const TONE_COLORS: Record<DotTone, { bg: string; fg: string; ring?: string }> = {
  root: { bg: "var(--color-root)", fg: "#FFFFFF" },
  third: { bg: "var(--color-third)", fg: "#1C1A17" },
  fifth: { bg: "var(--color-fifth)", fg: "#FFFFFF" },
  seventh: { bg: "var(--color-seventh)", fg: "#FFFFFF" },
  other: { bg: "#EDE3CF", fg: "#1C1A17" },
  open: { bg: "var(--color-ink)", fg: "var(--color-paper)" },
  ghost: { bg: "rgba(237,227,207,.14)", fg: "rgba(237,227,207,.8)", ring: "rgba(237,227,207,.3)" },
  mute: { bg: "transparent", fg: "var(--color-muted)" },
  good: { bg: "var(--color-fifth)", fg: "#FFFFFF" },
  bad: { bg: "var(--color-root)", fg: "#FFFFFF" },
};

/** Text-safe version of each role colour (brass is too light for text on paper). */
export const ROLE_TEXT: Record<ToneRole, string> = {
  root: "var(--color-role-root)",
  third: "var(--color-brass-ink)",
  fifth: "var(--color-role-fifth)",
  seventh: "var(--color-role-seventh)",
  other: "var(--color-muted)",
};
