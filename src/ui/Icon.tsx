import type { SVGProps } from "react";

/** One coherent icon set: 24px grid, 1.75 stroke, round caps — the same line language as the page art. */
const PATHS = {
  back: "M9 5l7 7-7 7",
  close: "M6 6l12 12M18 6L6 18",
  contents: "M5 7h14M5 12h14M5 17h9",
  text: "M4 18l5-12 5 12M5.8 14h6.4M16 18l2.7-6.5L21.4 18M16.9 16h3.6",
  bookmark: "M7 4h10v16l-5-4-5 4z",
  search: "M11 5a6 6 0 100 12 6 6 0 000-12zM16 16l4 4",
  download: "M12 4v11m0 0l-4-4m4 4l4-4M5 19h14",
  check: "M5 12.5l4.5 4.5L19 7.5",
  arrow: "M19 12H5m0 0l6-6m-6 6l6 6",
  chevron: "M15 5l-7 7 7 7",
  book: "M5 5.5C7.5 4.5 10 4.8 12 6.5c2-1.7 4.5-2 7-1V18c-2.5-1-5-.7-7 1-2-1.7-4.5-2-7-1z M12 6.5V19",
  github: "M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 00-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0020 4.77 5.07 5.07 0 0019.91 1S18.73.65 16 2.48a13.38 13.38 0 00-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 005 4.77a5.44 5.44 0 00-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 009 18.13V22",
  play: "M8 5.5v13L18.5 12z",
  pause: "M7.5 5.5h3v13h-3zM13.5 5.5h3v13h-3z",
  volume: "M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4zM15.5 9a4.2 4.2 0 010 6M18 6.5a8 8 0 010 11",
  mute: "M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4zM16 9.5l5 5M21 9.5l-5 5",
  expand: "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5",
  collapse: "M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5",
  loop: "M17 3l3 3-3 3M20 6H8a4 4 0 00-4 4v1M7 21l-3-3 3-3M4 18h12a4 4 0 004-4v-1",
  code: "M8.5 7l-5 5 5 5M15.5 7l5 5-5 5",
  film: "M5 4.5h14A1.5 1.5 0 0120.5 6v12a1.5 1.5 0 01-1.5 1.5H5A1.5 1.5 0 013.5 18V6A1.5 1.5 0 015 4.5zM8 4.5v15M16 4.5v15M3.5 9.5H8M3.5 14.5H8M16 9.5h4.5M16 14.5h4.5",
  copy: "M10 8.5h8a1.5 1.5 0 011.5 1.5v8a1.5 1.5 0 01-1.5 1.5h-8A1.5 1.5 0 018.5 18v-8A1.5 1.5 0 0110 8.5zM15.5 8.5v-3A1.5 1.5 0 0014 4H6a1.5 1.5 0 00-1.5 1.5V14A1.5 1.5 0 006 15.5h2.5",
  wrap: "M4 6h16M4 12h12a3 3 0 010 6h-3M15 16l-2 2 2 2M4 18h5",
  rewind: "M11 6l-6 6 6 6M18 6l-6 6 6 6",
  forward: "M6 6l6 6-6 6M13 6l6 6-6 6",
  file: "M7 3.5h7l4 4V20a.5.5 0 01-.5.5h-10A.5.5 0 017 20zM14 3.5V8h4",
  folder: "M3.5 6.5a1 1 0 011-1h4.2l2 2.2h8.8a1 1 0 011 1V18a1 1 0 01-1 1h-15a1 1 0 01-1-1z",
  down: "M6 9l6 6 6-6",
  share: "M12 15V4M8 8l4-4 4 4M5 12v7h14v-7",
  more: "M5 12h.01M12 12h.01M19 12h.01",
  sidebar: "M4.5 5.5h15v13h-15zM9.5 5.5v13",
  plus: "M12 5v14M5 12h14",
  minus: "M5 12h14",
  external: "M7 17L17 7M8.5 7H17v8.5",
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 22, filled = false, ...rest }: { name: IconName; size?: number; filled?: boolean } & SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" {...rest}>
      <path d={PATHS[name]} />
    </svg>
  );
}
