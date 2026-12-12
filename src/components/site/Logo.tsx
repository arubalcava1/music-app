/** Fretwork mark: a rosewood tile, two frets and a brass note. */
export function LogoMark({ size = 30 }: { size?: number }) {
  const k = size / 30;
  return (
    <span aria-hidden className="relative block shrink-0 overflow-hidden bg-rosewood" style={{ width: size, height: size, borderRadius: 8 * k }}>
      <span className="absolute" style={{ left: 4 * k, right: 4 * k, top: 14.5 * k, height: Math.max(1, k), background: "rgba(237,227,207,.5)" }} />
      <span className="absolute inset-y-0 bg-bone" style={{ left: 8 * k, width: 2 * k }} />
      <span className="absolute inset-y-0 bg-bone" style={{ left: 20 * k, width: 2 * k }} />
      <span className="absolute rounded-full bg-brass-light" style={{ left: 12 * k, top: 12 * k, width: 6 * k, height: 6 * k }} />
    </span>
  );
}
