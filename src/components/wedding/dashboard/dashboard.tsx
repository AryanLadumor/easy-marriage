"use client";

import type { DashboardTasks } from "@/modules/tasks/task";
import type { GuestSummary } from "@/modules/guests/guest";
import type { RsvpSummary } from "@/modules/invitations/invitation";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Icon } from "@/components/home/icon";
import type { EventSummary } from "@/modules/events/event";
import { WorkspaceShell } from "./workspace-shell";
import { PlanningOverview } from "./planning-overview";
import styles from "./dashboard.module.css";

type Props = {
  rsvp: RsvpSummary | null;
  guests: GuestSummary | null;
  tasks: DashboardTasks | null;
  events: EventSummary | null;
  name: string;
  admin: boolean;
  adminCount: number;
  title?: string;
  groomName: string;
  brideName: string;
  date: string;
  city?: string;
  timezone: string;
  timezoneLabel: string;
  description?: string;
  confirmation: string | null;
};

function countdown(date: string, timezone: string) {
  const today = new Intl.DateTimeFormat("sv-SE", { timeZone: timezone }).format(new Date());
  const days = (Date.parse(date) - Date.parse(today)) / 86400000;
  if (!days) return "Wedding day!";
  return `${Math.abs(days)} ${Math.abs(days) === 1 ? "day" : "days"} ${days > 0 ? "to go" : "ago"}`;
}

export function Dashboard({ rsvp, guests, tasks, events, name, admin, adminCount, title, groomName, brideName, date, city, timezone, timezoneLabel, description, confirmation }: Props) {
  const router = useRouter();
  const [remaining, setRemaining] = useState("");
  const formatted = new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "UTC" }).format(new Date(date));

  useEffect(() => {
    const refresh = () => setRemaining(countdown(date, timezone));
    refresh();
    const timer = setInterval(refresh, 60000);
    return () => clearInterval(timer);
  }, [date, timezone]);

  useEffect(() => {
    const refresh = () => router.refresh();
    const storage = (event: StorageEvent) => { if (event.key === "easymarriage-rsvp-change") refresh(); };
    window.addEventListener("focus", refresh);
    window.addEventListener("storage", storage);
    return () => { window.removeEventListener("focus", refresh); window.removeEventListener("storage", storage); };
  }, [router]);

  return (
    <WorkspaceShell name={name} admin={admin} active="Dashboard">
      {comingSoon => (
        <>
          {confirmation && <p role="status" className={styles.confirmation}>{confirmation}</p>}
          <section className={styles.hero}>
            <Image src="/wedding-couple.webp" alt="" fill preload sizes="(max-width: 680px) 100vw, 55vw" />
            <div>
              <span className={styles.eyebrow}>Your celebration, beautifully organised</span>
              {title && <p className={styles.weddingTitle}>{title}</p>}
              <h1>{brideName} <span>&amp;</span> {groomName}</h1>
              <div className={styles.facts}>
                <time dateTime={date}><Icon name="calendar" />{formatted}</time>
                {city && <span>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
                    <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" />
                    <circle cx="12" cy="10" r="2.7" />
                  </svg>
                  {city}
                </span>}
                <span><Icon name="globe" />{timezoneLabel}</span>
              </div>
              <div className={styles.actions}>
                <span><Icon name="heart" />{remaining}</span>
                <Link href="/wedding/edit" prefetch={false}>Edit details <Icon name="arrow" /></Link>
              </div>
            </div>
          </section>
          <PlanningOverview rsvp={rsvp} guests={guests} tasks={tasks} events={events} timezone={timezone} onPreview={comingSoon} />
          <section className={styles.details}>
            <h2>Wedding details</h2>
            <p>{timezoneLabel} · Active admins: {adminCount}</p>
            {description && <p>{description}</p>}
          </section>
        </>
      )}
    </WorkspaceShell>
  );
}
