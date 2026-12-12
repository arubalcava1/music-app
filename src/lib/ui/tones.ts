import type { ToneRole } from "../theory/notes";

export type DotTone = ToneRole | "open" | "ghost" | "mute" | "good" | "bad";

/** Background / text colour per tone. Brass gets ink text: white on brass fails contrast. */
export const TONE_COLORS: Record<DotTone, { bg: string; fg: string; ring?: string }> = {
  root: { bg: "#B4412C", fg: "#FFFFFF" },
  third: { bg: "#C8952C", fg: "#1C1A17" },
  fifth: { bg: "#4F6B52", fg: "#FFFFFF" },
  seventh: { bg: "#3E5C7A", fg: "#FFFFFF" },
  other: { bg: "#EDE3CF", fg: "#1C1A17" },
  open: { bg: "#1C1A17", fg: "#F4EFE6" },
  ghost: { bg: "rgba(237,227,207,.14)", fg: "rgba(237,227,207,.8)", ring: "rgba(237,227,207,.3)" },
  mute: { bg: "transparent", fg: "#6B6358" },
  good: { bg: "#4F6B52", fg: "#FFFFFF" },
  bad: { bg: "#B4412C", fg: "#FFFFFF" },
};

/** Text-safe version of each role colour (brass is too light for text on paper). */
export const ROLE_TEXT: Record<ToneRole, string> = {
  root: "#B4412C",
  third: "#8A6220",
  fifth: "#4F6B52",
  seventh: "#3E5C7A",
  other: "#6B6358",
};
