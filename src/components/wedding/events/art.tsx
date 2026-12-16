import type { EventType } from "@/modules/events/event";
import styles from "./events.module.css";

const paths = {
  ROKA: "M15 12a6 6 0 1 1-12 0 6 6 0 1 1 12 0 M21 12a6 6 0 1 1-12 0 6 6 0 1 1 12 0",
  ENGAGEMENT: "M19 14a7 7 0 1 1-14 0 7 7 0 1 1 14 0 M9 4l2-2h2l2 2-3 3z M9 4h6",
  MEHENDI: "M12 22V6m0 5Q4 11 4 3q8 0 8 8Zm0 5q0-7 8-7 0 7-8 7Zm0 3q-6 0-6-5 6 0 6 5Z",
  HALDI: "M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5M19 19l-1.5-1.5M5 19l1.5-1.5M19 5l-1.5 1.5",
  SANGEET: "M9 18a3 3 0 1 1-3-3h3V5l10-2v13a3 3 0 1 1-3-3h3M9 8l10-2",
  COCKTAIL: "M4 4h16l-8 10zM12 14v7m-4 0h8M7 8h10",
  WEDDING: "M2 21h20M5 21V8l7-5 7 5v13M5 8q3 6 7 1 4 5 7-1M12 3V1M8 21v-6q4-5 8 0v6",
  RECEPTION: "M12 22v-9Q5 13 4 5q5 0 8 6 3-6 8-6-1 8-8 8ZM9 7l3-5 3 5",
  CUSTOM: "M12 4v16M4 12h16",
  clock: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 3",
  pin: "M20 10q0 5-8 12Q4 15 4 10a8 8 0 1 1 16 0 M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  dress: "M10 6a2 2 0 1 1 2 2v3L2 18h20l-10-7",
  note: "M4 5h16M4 10h16M4 15h16M4 20h9",
};

export function Mark({ name }: { name: keyof typeof paths }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]} /></svg>;
}

export function Tile({ type }: { type?: EventType | null }) {
  return <span data-kind={type} className={styles.tile}><Mark name={type ?? "CUSTOM"} /></span>;
}

export function Sprig() {
  return <svg className={styles.sprig} viewBox="0 0 80 100" fill="none" stroke="currentColor" aria-hidden="true">
    <path d="M70 98Q68 53 26 30Q8 23 5 8Q19 10 26 30 M47 45Q35 55 17 51Q28 40 47 45 M58 59Q49 70 31 67Q42 55 58 59 M66 78Q55 90 39 81Q51 74 66 78" />
    <path d="M12 28v8m-4-4h8m14-17v6m-3-3h6" />
  </svg>;
}
