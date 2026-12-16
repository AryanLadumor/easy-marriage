import { useState, type FormEvent } from "react";
import { eventTypes, localParts, textLimits, toInstant, type EventFields, type EventType, type WeddingEvent } from "@/modules/events/event";
import { Tile } from "./art";
import styles from "./events.module.css";

const suggestions = {
  ...eventTypes, MEHENDI: "Mehendi Ceremony", HALDI: "Haldi Ceremony", SANGEET: "Sangeet Night",
  WEDDING: "Wedding Ceremony", ENGAGEMENT: "Engagement Ceremony", CUSTOM: "",
};

type Props = {
  event?: WeddingEvent;
  zone: string;
  zoneLabel: string;
  save: (fields: EventFields) => void;
  pending: boolean;
};

export function EventForm({ event, zone, zoneLabel, save, pending }: Props) {
  const start = event && localParts(event.startsAt, zone);
  const end = event?.endsAt ? localParts(event.endsAt, zone) : undefined;
  const [overnight, setOvernight] = useState(!!end && end.day !== start?.day);
  const [type, setType] = useState(event?.type ?? null);
  const [name, setName] = useState(event?.name ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const field = (key: string) => String(data.get(key) ?? "").trim();
    const invalid: Record<string, string> = {};
    if (!name.trim()) invalid.name = "Enter an event name.";
    if (!field("day")) invalid.day = "Choose the event date.";
    const startsAt = toInstant(field("day"), field("start"), zone, event?.startsAt);
    if (!field("start")) invalid.start = "Choose a start time.";
    else if (!startsAt && !invalid.day) invalid.start = "This time doesn’t exist in the wedding time zone.";
    const lastDay = overnight ? field("lastDay") : field("day");
    if (overnight && !lastDay) invalid.lastDay = "Choose an end date.";
    if (overnight && !field("end")) invalid.end = "Choose an end time.";
    const endsAt = field("end") ? toInstant(lastDay, field("end"), zone, event?.endsAt) : null;
    if (field("end") && lastDay && !endsAt) invalid.end = "Choose a valid time in the wedding time zone.";
    if (endsAt && startsAt && endsAt <= startsAt) invalid.end = "End must be after start. Add an end date for overnight events.";
    setErrors(invalid);
    if (!startsAt || Object.keys(invalid).length) {
      const first = form.elements.namedItem(Object.keys(invalid)[0]);
      if (first instanceof HTMLElement) first.focus();
      return;
    }
    save({ type, name: name.trim(), startsAt, endsAt, venueName: field("venueName"), address: field("address"),
      dressCode: field("dressCode"), description: field("description") });
  }

  function dateInput(key: string, label: string, value?: string, required = true) {
    return <label>{label} {required ? "*" : <span>(Optional)</span>}
      <input type={key === "day" || key === "lastDay" ? "date" : "time"} name={key} required={required}
        defaultValue={value} aria-invalid={!!errors[key]} />
      {errors[key] && <small role="alert">{errors[key]}</small>}
    </label>;
  }

  return (
    <form noValidate id="event-form" onSubmit={submit} className={styles.form}>
      <fieldset disabled={pending}>
        <legend>What are you celebrating?</legend>
        <p>Choose an event type or create your own.</p>
        <div className={styles.types}>
          {(Object.keys(eventTypes) as EventType[]).map(key => (
            <button type="button" key={key} aria-pressed={type === key} onClick={() => {
              if (!name.trim() || (type && name === suggestions[type])) setName(suggestions[key]);
              setType(key);
            }}>
              <Tile type={key} />{eventTypes[key]}
            </button>
          ))}
        </div>
        <label>Event name *
          <input name="name" required value={name} maxLength={textLimits.name}
            aria-invalid={!!errors.name} onChange={e => setName(e.target.value)} placeholder="Name your celebration" />
          {errors.name && <small role="alert">{errors.name}</small>}
        </label>
        <h3>Date and time</h3>
        {dateInput("day", "Event date", start?.day)}
        <div className={styles.times}>
          {dateInput("start", "Start time", start?.time)}
          {dateInput("end", "End time", end?.time, overnight)}
        </div>
        {overnight && dateInput("lastDay", "End date", end?.day)}
        <button type="button" className={styles.toggle} onClick={() => setOvernight(!overnight)}>
          {overnight ? "− Remove end date" : "+ Add end date (for celebrations past midnight)"}
        </button>
        <small>All times in {zoneLabel}</small>
        <h3>Venue</h3>
        <label>Venue name <span>(Optional)</span>
          <input name="venueName" defaultValue={event?.venueName} maxLength={textLimits.venueName} />
        </label>
        <label>Venue address <span>(Optional)</span>
          <textarea name="address" defaultValue={event?.address} maxLength={textLimits.address} rows={2} />
        </label>
        <h3>Additional details</h3>
        <label>Dress code <span>(Optional)</span>
          <input name="dressCode" defaultValue={event?.dressCode} maxLength={textLimits.dressCode} />
        </label>
        <label>Description <span>(Optional)</span>
          <textarea name="description" defaultValue={event?.description} maxLength={textLimits.description} rows={4} />
        </label>
      </fieldset>
    </form>
  );
}
