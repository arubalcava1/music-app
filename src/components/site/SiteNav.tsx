"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogoMark } from "./Logo";
import { InstrumentMenu } from "./InstrumentMenu";
import { SearchIcon } from "./CommandPalette";
import { usePalette } from "./palette-store";
import { ThemeToggle } from "./ThemeToggle";

export const NAV = [
  { href: "/chords", label: "Chords" },
  { href: "/scales", label: "Scales" },
  { href: "/keys", label: "Keys" },
  { href: "/train", label: "Train" },
];

export function SiteNav() {
  const path = usePathname();
  const openPalette = usePalette((p) => p.setOpen);
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-paper/90 backdrop-blur-md dark:bg-paper/60 dark:backdrop-blur-xl">
      <div className="mx-auto flex max-w-[1280px] items-center gap-4 px-5 py-3.5 md:gap-7 md:px-8">
        <Link href="/" aria-label="Fretwork home" className="flex items-center gap-2.5 text-ink no-underline">
          <LogoMark />
          <span className="font-display text-[23px] font-medium leading-none tracking-[-0.015em]">Fretwork</span>
        </Link>
        <nav aria-label="Primary" className="hidden items-center gap-0.5 md:flex">
          {NAV.map((n) => {
            const active = path === n.href || path.startsWith(n.href + "/") || (n.href === "/keys" && path.startsWith("/progressions"));
            return (
              <Link
                key={n.href}
                href={n.href}
                aria-current={active ? "page" : undefined}
                className={`rounded-full px-[15px] py-2.5 text-sm font-medium leading-none transition-colors ${active ? "metal bg-accent text-accent-ink" : "text-ink hover:bg-paper-2"}`}
              >
                {n.label}
              </Link>
            );
          })}
        </nav>
        <div className="flex-1" />
        <button
          type="button"
          onClick={() => openPalette(true)}
          className="glass flex h-11 items-center gap-2.5 rounded-xl border border-line bg-paper-3 px-3 text-sm text-muted transition-colors hover:border-ink-2 lg:min-w-[280px] lg:pl-3.5"
          aria-label="Search chords, scales and keys"
        >
          <SearchIcon />
          <span className="hidden flex-1 text-left lg:inline">Search chords, scales, keys</span>
          <kbd className="hidden rounded-md bg-paper-2 px-1.5 py-1 font-mono text-[11px] text-ink-2 lg:inline">⌘K</kbd>
        </button>
        <ThemeToggle />
        <InstrumentMenu />
      </div>
    </header>
  );
}

export function MobileTabBar() {
  const path = usePathname();
  return (
    <nav aria-label="Primary" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-line bg-paper-3/95 px-2 pb-[calc(env(safe-area-inset-bottom)+10px)] pt-2 backdrop-blur-md dark:bg-paper/70 dark:backdrop-blur-xl md:hidden">
      {NAV.map((n) => {
        const active = path.startsWith(n.href);
        return (
          <Link
            key={n.href}
            href={n.href}
            aria-current={active ? "page" : undefined}
            className={`flex flex-col items-center gap-1.5 py-2 text-[11px] ${active ? "font-semibold text-ink" : "font-medium text-muted"}`}
          >
            <span className={`h-[3px] w-[22px] rounded-full ${active ? "bg-root dark:bg-brass" : "bg-transparent"}`} />
            {n.label}
          </Link>
        );
      })}
    </nav>
  );
}
