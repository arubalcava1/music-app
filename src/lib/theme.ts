"use client";

import { create } from "zustand";
import { DARK_QUERY, THEME_KEY as KEY } from "./theme-script";

export type ThemePref = "light" | "dark" | "system";

function readPref(): ThemePref {
  try {
    const v = localStorage.getItem(KEY);
    return v === "light" || v === "dark" ? v : "system";
  } catch {
    return "system";
  }
}

function resolve(pref: ThemePref): "light" | "dark" {
  if (pref !== "system") return pref;
  return window.matchMedia(DARK_QUERY).matches ? "dark" : "light";
}

function apply(pref: ThemePref, animate: boolean) {
  const root = document.documentElement;
  if (animate) {
    root.classList.add("theme-fade");
    window.setTimeout(() => root.classList.remove("theme-fade"), 450);
  }
  root.setAttribute("data-theme", resolve(pref));
}

export const useTheme = create<{ pref: ThemePref }>(() => ({ pref: "system" }));

/** Save and apply a preference. */
export function setTheme(pref: ThemePref) {
  try {
    if (pref === "system") localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, pref);
  } catch {}
  useTheme.setState({ pref });
  apply(pref, true);
}

/** Flip between light and dark, from whatever is showing now. */
export function toggleTheme() {
  setTheme(document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark");
}

/**
 * Call once on mount: loads the saved preference, re-applies it (React can reset <html> attributes
 * in development) and follows the OS setting while the preference is "system".
 */
export function initTheme(): () => void {
  const pref = readPref();
  useTheme.setState({ pref });
  apply(pref, false);
  const mq = window.matchMedia(DARK_QUERY);
  const onChange = () => {
    if (useTheme.getState().pref === "system") apply("system", true);
  };
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}
