const paths = {
  edit: 'm4 16-1 5 5-1L20 8l-4-4zm10-10 4 4',
  trash: 'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7',
  arrow: 'M4 12h15m-6-6 6 6-6 6',
  chevron: 'm7 10 5 5 5-5',
  plus: 'M12 5v14M5 12h14',
  close: 'm6 6 12 12M18 6 6 18',
  search: 'M20 20l-5-5m2-5a7 7 0 1 1-14 0 7 7 0 0 1 14 0',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Zm13 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  hidden: 'm3 3 18 18M10 5c7-1 12 7 12 7l-3 4M6 6c-3 2-4 6-4 6s5 9 14 6',
  lock: 'M6 10h12v10H6zm2 0V7a4 4 0 0 1 8 0v3',
  mail: 'M3 5h18v14H3zm0 1 9 7 9-7',
  grid: 'M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z',
  users:
    'M15 20v-2a5 5 0 0 0-5-5H8a5 5 0 0 0-5 5v2m10-13a4 4 0 1 1-8 0 4 4 0 1 1 8 0m3-4a4 4 0 0 1 0 8m2 3a5 5 0 0 1 3 5',
  kit: 'm12 3 9 5-9 5-9-5zm-9 9 9 5 9-5M3 16l9 5 9-5',
  logout: 'M10 4H4v16h6m-2-8h13m-5-5 5 5-5 5',
  check: 'm4 12 5 5L20 6',
  user: 'M5 21v-2a7 7 0 0 1 14 0v2m-3-14a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
  dept: 'M4 21V4h11v17m0-14h5v14M7 8h4m-4 4h4m-4 4h4',
  brief: 'M3 7h18v13H3zm5 0V4h8v3M3 12c6 3 12 3 18 0',
  filter: 'M4 7h16M7 12h10m-7 5h4M8 5v4m8 1v4m-4 1v4',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  up: 'M5 19 19 5M6 5h13v13',
} as const;
export type IconName = keyof typeof paths;
export function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}
