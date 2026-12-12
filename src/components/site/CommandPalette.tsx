"use client";

import { Command } from "cmdk";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { searchIndex } from "@/lib/search";
import { usePalette } from "./palette-store";

const GROUPS = ["Chords", "Scales", "Keys", "Train", "Pages"];
const SUGGESTED = ["/chords/a/minor-7", "/scales/d/dorian", "/keys/e-major", "/train/strings", "/progressions"];

export function CommandPalette() {
  const { open, setOpen } = usePalette();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const items = useMemo(() => searchIndex(), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen(!usePalette.getState().open);
      }
      if (e.key === "/" && !isTyping(e.target)) {
        e.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setOpen]);

  useEffect(() => {
    if (!open) setQuery("");
  }, [open]);

  const go = (href: string) => {
    setOpen(false);
    router.push(href);
  };

  const shown = query ? items : items.filter((i) => SUGGESTED.includes(i.href));

  return (
    <Command.Dialog
      open={open}
      onOpenChange={setOpen}
      label="Search chords, scales, keys"
      shouldFilter={!!query}
      loop
      overlayClassName="fixed inset-0 z-50 bg-slab/40 backdrop-blur-sm dark:bg-black/60"
      contentClassName="fixed left-1/2 top-[12vh] z-50 w-[min(640px,calc(100vw-32px))] pop -translate-x-1/2 overflow-hidden rounded-[18px] border border-transparent bg-paper-3 shadow-[0_40px_80px_-20px_rgba(28,26,23,.45)] rise"
    >
      <div className="flex items-center gap-3 border-b border-line-2 px-5 py-4">
        <SearchIcon />
        <Command.Input
          value={query}
          onValueChange={setQuery}
          placeholder="Try “am7”, “dorian in d”, “key of e”"
          className="min-w-0 flex-1 bg-transparent py-1.5 font-display text-[21px] text-ink placeholder:text-muted/70 focus:outline-none"
        />
        <kbd className="rounded-lg border border-line bg-paper px-2.5 py-1.5 font-mono text-xs text-ink-2">esc</kbd>
      </div>
      <Command.List className="max-h-[min(420px,60vh)] overflow-y-auto p-2">
        <Command.Empty className="px-4 py-6 text-muted">Nothing matches yet. Try a chord like “Dm7”.</Command.Empty>
        {GROUPS.map((g) => {
          const list = shown.filter((i) => i.group === g);
          if (!list.length) return null;
          return (
            <Command.Group key={g} heading={query ? g : g === "Chords" ? "Suggested" : undefined}>
              {list.map((i) => (
                <Command.Item
                  key={i.href}
                  value={`${i.title} ${i.href}`}
                  keywords={i.keywords}
                  onSelect={() => go(i.href)}
                  className="flex cursor-pointer items-center gap-4 rounded-[10px] px-3.5 py-3 text-ink"
                >
                  <span className="w-16 shrink-0 text-[11px] font-semibold uppercase tracking-[0.12em] text-brass-ink">{i.group}</span>
                  <span className="flex-1 text-[16px] font-medium">{i.title}</span>
                  <span className="font-mono text-xs text-muted">{i.meta}</span>
                </Command.Item>
              ))}
            </Command.Group>
          );
        })}
      </Command.List>
      <div className="flex gap-5 border-t border-line-2 px-5 py-3 font-mono text-xs text-muted">
        <span>↑↓ move</span>
        <span>↵ open</span>
        <span>esc close</span>
      </div>
    </Command.Dialog>
  );
}

function isTyping(t: EventTarget | null) {
  const el = t as HTMLElement | null;
  return !!el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable);
}

export function SearchIcon({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className={`text-muted ${className}`}>
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-4-4" />
    </svg>
  );
}
