"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { BrandLink } from "@/components/brand-link";
import { Icon } from "@/components/home/icon";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { PlanningOverview } from "./planning-overview";
import styles from "./dashboard.module.css";

const groups = [
  ["Planning", [["Events", "calendar"], ["Tasks", "check"]]],
  ["Guest management", [["Guest list", "users"], ["Invitations", "mail"], ["RSVP", "heart"]]],
  ["Finance & vendors", [["Expenses", "wallet"], ["Vendors", "store"]]],
  ["Wedding experience", [["Wedding website", "globe"], ["Gallery", "photo"], ["Livestream", "video"]]],
] as const;

type Props = {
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

export function Dashboard({ name, admin, adminCount, title, groomName, brideName, date, city, timezone, timezoneLabel, description, confirmation }: Props) {
  const drawer = useRef<HTMLDialogElement>(null);
  const account = useRef<HTMLDetailsElement>(null);
  const [notice, setNotice] = useState<{ feature: string } | null>(null);
  const [remaining, setRemaining] = useState("");
  const initials = name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase();
  const formatted = new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "UTC" }).format(new Date(date));

  useEffect(() => {
    // Disabling Sign out can blur it without the user leaving the menu.
    function dismissOutside(event: Event) {
      const menu = account.current;
      if (menu?.open && event.target instanceof Node && !menu.contains(event.target)) {
        menu.open = false;
      }
    }
    document.addEventListener("pointerdown", dismissOutside);
    document.addEventListener("focusin", dismissOutside);
    return () => {
      document.removeEventListener("pointerdown", dismissOutside);
      document.removeEventListener("focusin", dismissOutside);
    };
  }, []);

  useEffect(() => {
    const refresh = () => setRemaining(countdown(date, timezone));
    refresh();
    const timer = setInterval(refresh, 60000);
    return () => clearInterval(timer);
  }, [date, timezone]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 4000);
    return () => clearTimeout(timer);
  }, [notice]);

  function comingSoon(feature: string) {
    drawer.current?.close();
    if (account.current) account.current.open = false;
    setNotice({ feature });
  }

  const profile = (
    <div className={styles.profile}>
      <div className={styles.identity}>
        <span className={styles.avatar} aria-hidden="true">{initials || "•"}</span>
        <div><strong title={name}>{name}</strong><small>{admin ? "Admin" : "Manager"}</small></div>
      </div>
      <div className={styles.profileActions}>
        <button onClick={() => comingSoon("Account settings")}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
            <path d="M3 7h4m6 0h8M3 17h8m6 0h4" />
            <circle cx="10" cy="7" r="3" />
            <circle cx="14" cy="17" r="3" />
          </svg>
          Account settings
          <Icon name="chevron" />
        </button>
        <SignOutButton className={styles.signout} errorClassName={styles.error}
          label={<>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M10 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h5m0-8h11m-4-4 4 4-4 4" />
            </svg>
            Sign out
          </>}
          onSignedOut={() => window.location.replace("/login?signedOut=1")} />
      </div>
    </div>
  );

  const navigation = (
    <nav aria-label="Wedding navigation" className={styles.navigation}>
      <a href="#dashboard" aria-current="page" onClick={() => drawer.current?.close()}><Icon name="grid" />Dashboard</a>
      {groups.map(([heading, items]) => (
        <div key={heading}>
          <h2>{heading}</h2>
          {items.map(([label, icon]) => (
            <button key={label} onClick={() => comingSoon(label)}><Icon name={icon} />{label}</button>
          ))}
        </div>
      ))}
      <h2>Settings</h2>
      <Link href="/wedding/edit" prefetch={false}><Icon name="calendar" />Wedding details</Link>
      {admin && <Link href="/wedding/members" prefetch={false}><Icon name="users" />Wedding members</Link>}
    </nav>
  );

  return (
    <div id="dashboard" className={styles.shell}>
      <aside className={styles.sidebar}>
        <BrandLink className={styles.brand} />
        {navigation}
      </aside>
      <dialog ref={drawer} className={styles.drawer} aria-label="Wedding menu">
        <div className={styles.row}>
          <BrandLink className={styles.brand} />
          <button aria-label="Close menu" onClick={() => drawer.current?.close()}>×</button>
        </div>
        {navigation}
      </dialog>
      <div className={styles.workspace}>
        <header className={styles.header}>
          <button className={styles.menu} aria-label="Open menu" onClick={() => drawer.current?.showModal()}><Icon name="menu" /></button>
          <BrandLink className={styles.mobileBrand} />
          <strong>Dashboard</strong>
          <button className={styles.bell} aria-label="Notifications" onClick={() => comingSoon("Notifications")}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 17h14l-1.5-3V9a5.5 5.5 0 0 0-11 0v5L5 17Z M10 19a2 2 0 0 0 4 0" />
            </svg>
          </button>
          <details className={styles.account} ref={account}
            onKeyDown={event => { if (event.key === "Escape") event.currentTarget.open = false; }}>
            <summary aria-label={`Account for ${name}`}>
              <span className={styles.avatar}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
                  <circle cx="12" cy="8" r="3.5" />
                  <path d="M5 20a7 6 0 0 1 14 0Z" />
                </svg>
              </span>
            </summary>
            {profile}
          </details>
        </header>
        <main className={styles.content}>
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
          <PlanningOverview onPreview={comingSoon} />
          <section className={styles.details}>
            <h2>Wedding details</h2>
            <p>{timezoneLabel} · Active admins: {adminCount}</p>
            {description && <p>{description}</p>}
          </section>
        </main>
      </div>
      <div role="status">
        {notice && <div className={styles.toast}>
          <div><strong>Coming Soon</strong><p>{notice.feature} will be available soon.</p></div>
          <button aria-label="Dismiss" onClick={() => setNotice(null)}>×</button>
        </div>}
      </div>
    </div>
  );
}
