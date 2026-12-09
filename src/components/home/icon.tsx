const icons = {
  grid: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  calendar: "M3 6h18v15H3z M7 3v6 M17 3v6 M3 11h18",
  check: "M21 12a9 9 0 1 1-9-9 M8 11l4 4 9-10",
  users: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M22 21v-2a4 4 0 0 0-3-4 M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0z M17 3.2a4 4 0 0 1 0 7.6",
  wallet: "M20 8V5H4v14h16v-3 M16 8h6v8h-6a4 4 0 0 1 0-8z M17 12h1",
  store: "M4 10v11h16V10 M3 10l2-6h14l2 6 M3 10h18 M9 21v-6h6v6",
  mail: "M3 5h18v14H3z M4 6l8 7 8-7",
  globe: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0z M2 12h20 M12 2c5 5 5 15 0 20-5-5-5-15 0-20z",
  heart: "M12 21 4 13C-2 7 6 1 12 7c6-6 14 0 8 6z",
  shield: "M12 22c5-3 8-6 8-12V5l-8-3-8 3v5c0 6 3 9 8 12z M8 12l3 3 5-6",
  lock: "M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3 M12 14v3",
  qr: "M3 3h6v6H3z M15 3h6v6h-6z M3 15h6v6H3z M13 13h4v4h-4z M21 13v4h-2 M13 21h4 M19 19h2v2",
  video: "M3 5h18v14H3z M10 9l5 3-5 3z",
  photo: "M3 4h18v16H3z M3 17l6-6 4 4 3-2 5 5 M16 8h.01",
  link: "M10 14l4-4 M8 16l-2 2a3 3 0 0 1-4-4l5-5a3 3 0 0 1 4 0 M16 8l2-2a3 3 0 0 1 4 4l-5 5a3 3 0 0 1-4 0",
  menu: "M3 6h18 M3 12h18 M3 18h18",
  arrow: "M4 12h15 M13 6l6 6-6 6",
  chevron: "m6 9 6 6 6-6",
} as const;

type IconName = keyof typeof icons;

export function Icon({ name }: { name: IconName }) {
  return (
    <svg className="home-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={icons[name]} />
    </svg>
  );
}
