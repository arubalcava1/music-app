import Link from "next/link";

export function Container({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`mx-auto max-w-[1280px] px-5 md:px-8 ${className}`}>{children}</div>;
}

export function Eyebrow({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <p className={`text-xs font-semibold uppercase leading-none tracking-[0.16em] text-brass-ink ${className}`}>{children}</p>;
}

export function SectionHeading({ n, children, aside, id }: { n?: string; children: React.ReactNode; aside?: React.ReactNode; id?: string }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 border-t border-ink pb-6 pt-3.5">
      <h2 id={id} className="text-xs font-semibold uppercase leading-none tracking-[0.16em]">
        {n && <span className="mr-2.5 font-mono text-brass-ink">{n}</span>}
        {children}
      </h2>
      {aside}
    </div>
  );
}

export function PillLink({ href, active, children, className = "" }: { href: string; active?: boolean; children: React.ReactNode; className?: string }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      scroll={false}
      className={`inline-flex min-w-[42px] items-center justify-center rounded-full border px-3 py-2 text-[13px] font-medium leading-none transition-colors ${
        active ? "metal border-ink bg-accent text-accent-ink" : "border-line text-ink hover:bg-paper-2"
      } ${className}`}
    >
      {children}
    </Link>
  );
}

export function ChipLink({ href, children, meta }: { href: string; children: React.ReactNode; meta?: React.ReactNode }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2 rounded-full border border-line px-3.5 py-2.5 text-sm font-medium leading-none text-ink transition-colors hover:bg-paper-2">
      {children}
      {meta && <span className="font-mono text-xs text-brass-ink">{meta}</span>}
    </Link>
  );
}

export function Aside({ children }: { children: React.ReactNode }) {
  return (
    <aside className="rounded-r-2xl border-l-2 border-third bg-paper-4 px-7 py-6">
      <p className="font-display text-[19px] leading-normal">{children}</p>
    </aside>
  );
}

export function PlayIcon({ size = 12 }: { size?: number }) {
  return (
    <svg aria-hidden width={size} height={size} viewBox="0 0 12 12">
      <path d="M2 1l9 5-9 5z" fill="currentColor" />
    </svg>
  );
}
