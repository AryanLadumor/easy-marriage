import { useState, type FormEvent } from "react";
import { displayDate, eventHours } from "@/modules/events/event";
import { isGuestEmailValid, type Guest, type GuestEvent, type GuestFields } from "@/modules/guests/guest";
import { Tile } from "../events/art";
import ui from "../events/events.module.css";
import styles from "./guests.module.css";

export function GuestForm({ guest, events, zone, busy, save }: {
  guest?: Guest; events: GuestEvent[]; zone: string; busy: boolean; save: (fields: GuestFields) => void;
}) {
  const [size, setSize] = useState(String(guest?.maxGuests ?? 1));
  const [ids, setIds] = useState(guest?.invitedEventIds ?? []);
  const [error, setError] = useState("");
  const eligible = events.filter(event => !event.archivedAt || guest?.invitedEventIds.includes(event.id));
  const active = eligible.filter(event => !event.archivedAt);
  const unavailable = (guest?.invitedEventIds ?? []).filter(id => !eligible.some(event => event.id === id));
  const minimum = Math.max(1, guest?.attendingCount ?? 0);

  function toggle(id: string) {
    setIds(current => current.includes(id) ? current.filter(value => value !== id) : [...current, id]);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = String(data.get("name")).trim();
    const email = String(data.get("email")).trim();
    const phone = String(data.get("phone")).trim();
    if (!name) { setError("Enter a guest name."); return; }
    if (!isGuestEmailValid(email)) { setError("Enter a valid email address."); return; }
    if (phone && !/^(?=.*\d)[\d+().\s-]+$/u.test(phone)) { setError("Enter a valid phone number."); return; }
    if (ids.length > 100) { setError("Select up to 100 events."); return; }
    setError("");
    save({ name, phone, email, notes: String(data.get("notes")), maxGuests: Number(size), invitedEventIds: ids });
  }

  return (
    <form id="guest-form" onSubmit={submit} className={ui.form}>
      <fieldset disabled={busy}>
        <label>Guest name *<input name="name" required maxLength={120} defaultValue={guest?.name} /></label>
        <label>Email <span>(Optional)</span><input type="email" name="email" maxLength={254} defaultValue={guest?.email} /></label>
        <label>Phone <span>(Optional)</span><input type="tel" name="phone" maxLength={40} defaultValue={guest?.phone} /></label>
        <label htmlFor="guest-capacity">Maximum guests allowed</label>
        <div className={styles.stepper}>
          <button type="button" aria-label="Decrease party size" disabled={Number(size) <= minimum}
            onClick={() => setSize(String(Math.max(minimum, Math.floor(Number(size) || minimum) - 1)))}>−</button>
          <input id="guest-capacity" name="maxGuests" type="number" min={minimum} max={10000} step={1}
            required value={size} onChange={event => setSize(event.target.value)} />
          <button type="button" aria-label="Increase party size" disabled={Number(size) >= 10000}
            onClick={() => setSize(String(Math.min(10000, Math.floor(Number(size) || 0) + 1)))}>+</button>
        </div>
        <small>Includes the primary guest.</small>
        <h3>Invited events</h3>
        {!!eligible.length && <div className={styles.eventControls}>
          <button type="button" disabled={!active.length} onClick={() => setIds(current =>
            [...new Set([...current, ...active.map(event => event.id)])])}>Select all active events</button>
          <button type="button" disabled={!ids.length} onClick={() => setIds([])}>Clear selection</button>
        </div>}
        {!active.length && <p>No active events yet. You can still save this guest.</p>}
        {eligible.map(event => (
          <label className={styles.eventChoice} key={event.id}>
            <Tile type={event.type} />
            <span><strong>{event.name}{event.archivedAt && " · Archived"}</strong>
              <small>{displayDate(event.startsAt, zone)} · {eventHours(event, zone)}</small>
            </span>
            <input type="checkbox" checked={ids.includes(event.id)} onChange={() => toggle(event.id)} />
          </label>
        ))}
        {unavailable.map((id, index) => <label className={styles.eventChoice} key={id}>
          <span>Unavailable event {unavailable.length > 1 ? index + 1 : ""}</span>
          <input type="checkbox" checked={ids.includes(id)} onChange={() => toggle(id)} />
        </label>)}
        <small>{ids.length} selected</small>
        <label>Private notes <span>(Optional)</span><textarea name="notes" maxLength={2000} rows={4} defaultValue={guest?.notes} /></label>
        {error && <p role="alert" className={styles.error}>{error}</p>}
      </fieldset>
    </form>
  );
}
