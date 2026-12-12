import { useId } from "react";

// The cross inlay's outline: shaft, crossbar, four flared tips and the centre lozenge (64×64 grid).
const CROSS = [
  "M27.8,13h8.4v39h-8.4z",
  "M18,23.8h28v8.4h-28z",
  "M36.2,15.5 Q36.6,11.3 40.8,12.2 Q38.3,9.2 37.5,6.3 Q35.4,7.1 33.9,5.9 Q33.3,3.8 32.0,-1.3 Q30.7,3.8 30.1,5.9 Q28.6,7.1 26.5,6.3 Q25.7,9.2 23.2,12.2 Q27.4,11.3 27.8,15.5Z",
  "M27.8,49.5 Q27.4,53.7 23.2,52.8 Q25.7,55.8 26.5,58.7 Q28.6,57.9 30.1,59.1 Q30.7,61.2 32.0,66.3 Q33.3,61.2 33.9,59.1 Q35.4,57.9 37.5,58.7 Q38.3,55.8 40.8,52.8 Q36.6,53.7 36.2,49.5Z",
  "M20.5,23.8 Q16.3,23.4 17.2,19.2 Q14.2,21.7 11.3,22.5 Q12.1,24.6 10.9,26.1 Q8.8,26.7 3.7,28.0 Q8.8,29.3 10.9,29.9 Q12.1,31.4 11.3,33.5 Q14.2,34.3 17.2,36.8 Q16.3,32.6 20.5,32.2Z",
  "M43.5,32.2 Q47.7,32.6 46.8,36.8 Q49.8,34.3 52.7,33.5 Q51.9,31.4 53.1,29.9 Q55.2,29.3 60.3,28.0 Q55.2,26.7 53.1,26.1 Q51.9,24.6 52.7,22.5 Q49.8,21.7 46.8,19.2 Q47.7,23.4 43.5,23.8Z",
  "M32,16.8 Q36,24 43.2,28 Q36,32 32,39.2 Q28,32 20.8,28 Q28,24 32,16.8Z",
];

/** Fretwork mark: a rosewood fretboard tile with a pearl cross inlay (same art as the favicon). */
export function LogoMark({ size = 30 }: { size?: number }) {
  const id = "fw" + useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const u = (name: string) => `url(#${id}${name})`;
  return (
    <svg aria-hidden width={size} height={size} viewBox="0 0 64 64" className="block shrink-0" style={{ borderRadius: (8 / 30) * size }}>
      <defs>
        <linearGradient id={`${id}f`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#2a2824" />
          <stop offset=".45" stopColor="#bdb7a8" />
          <stop offset="1" stopColor="#2e2c28" />
        </linearGradient>
        <linearGradient id={`${id}p`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f2ede3" />
          <stop offset=".5" stopColor="#d8d3cb" />
          <stop offset="1" stopColor="#c4bcae" />
        </linearGradient>
        <radialGradient id={`${id}w`} cx=".5" cy=".45" r=".7">
          <stop offset="0" stopColor="#4a2e1b" />
          <stop offset="1" stopColor="#1a0f09" />
        </radialGradient>
        <radialGradient id={`${id}a`} cx=".35" cy=".3" r=".9">
          <stop offset="0" stopColor="#9fd6c4" />
          <stop offset=".5" stopColor="#2f6f88" />
          <stop offset="1" stopColor="#4a3a6a" />
        </radialGradient>
        <filter id={`${id}o`} x="-20%" y="-20%" width="140%" height="140%">
          <feMorphology in="SourceAlpha" operator="dilate" radius="1.5" result="d" />
          <feFlood floodColor="#000" />
          <feComposite in2="d" operator="in" />
        </filter>
      </defs>
      <rect width="64" height="64" fill={u("w")} />
      <rect x="3" width="5" height="64" fill={u("f")} />
      <rect x="56" width="5" height="64" fill={u("f")} />
      <g transform="translate(32 32.5) scale(0.55) translate(-32 -32.5)">
        <g filter={u("o")}>
          {CROSS.map((d) => <path key={d} d={d} />)}
        </g>
        <g fill={u("p")}>
          {CROSS.map((d) => <path key={d} d={d} />)}
        </g>
        <path d="M32,22.6 L37.4,28 L32,33.4 L26.6,28Z" fill="#050302" />
        <path d="M32,23.8 L36.2,28 L32,32.2 L27.8,28Z" fill={u("a")} />
      </g>
    </svg>
  );
}
