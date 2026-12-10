"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  DEFAULT_WEDDING_TIME_ZONE,
  WEDDING_DESCRIPTION_MAX_LENGTH,
  WEDDING_NAME_MAX_LENGTH,
  normalizeWeddingDescription,
  weddingTimeZoneLabel,
  type WeddingDetails,
  type WeddingFieldErrors,
} from "@/modules/weddings/wedding-input";
import styles from "./wedding.module.css";

const fields = [
  { name: "brideName", label: "Bride’s name", placeholder: "e.g. Ananya" },
  { name: "groomName", label: "Groom’s name", placeholder: "e.g. Rohan" },
] as const;

type FormError = { message: string; fields?: WeddingFieldErrors };

type WeddingFormProps = {
  timeZones: string[];
  initialDetails?: WeddingDetails & { id: string; description?: string };
};

export function WeddingForm({ timeZones, initialDetails }: WeddingFormProps) {
  const router = useRouter();
  const editing = initialDetails !== undefined;
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<FormError>();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const formData = new FormData(event.currentTarget);
    const city = String(formData.get("location") ?? "").trim();
    formData.delete("location");
    const entries = Array.from(formData);
    const details = Object.fromEntries(initialDetails ? entries.filter(([name, value]) => {
      const original = initialDetails[name as keyof typeof initialDetails] ?? "";
      if (name === "description" && typeof value === "string" && typeof original === "string") {
        return normalizeWeddingDescription(value) !== normalizeWeddingDescription(original);
      }
      return value !== original;
    }) : entries);
    const input = {
      ...details,
      ...(!editing || city !== (initialDetails.location?.city ?? "") ? { location: { city } } : {}),
    };
    if (editing && !Object.keys(input).length) {
      router.replace("/wedding");
      return;
    }
    setPending(true);
    setError(undefined);

    try {
      const response = await fetch(editing ? "/api/v1/weddings/current" : "/api/v1/weddings", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(initialDetails ? { ...input, expectedWeddingId: initialDetails.id } : input),
      });
      if (response.ok) {
        if (editing) window.location.replace("/wedding?saved=1");
        else router.replace("/wedding?created=1");
        return;
      }
      if (response.status === 401) {
        router.replace("/login");
        return;
      }
      const { error: failure } = await response.json();
      if (response.status === 409 && failure?.code === "WEDDING_ALREADY_EXISTS") {
        router.replace("/wedding");
        return;
      }
      setError(failure ?? { message: editing ? "Couldn’t save your wedding details. Try again shortly." : "Couldn’t create your wedding. Try again shortly." });
    } catch {
      setError({ message: "Couldn’t reach the server. Try again shortly." });
    }
    setPending(false);
  }

  function fieldError(name: keyof WeddingFieldErrors) {
    const message = error?.fields?.[name];
    return message && <span id={`error-${name}`} className={styles.fieldError}>{message}</span>;
  }

  function fieldAccessibility(name: keyof WeddingFieldErrors) {
    return error?.fields?.[name] ? { "aria-invalid": true, "aria-describedby": `error-${name}` } : {};
  }

  return (
    <form className={styles.form} method="post" onSubmit={submit}>
      <fieldset className={styles.group} disabled={pending}>
        {!editing && <legend className={styles.eyebrow}>Couple details</legend>}
        <div className={styles.fieldGrid}>
          {fields.map(({ name, label, placeholder }) => (
            <label className={styles.field} key={name}>
              {label}
              <input name={name} defaultValue={initialDetails?.[name]} placeholder={placeholder} required maxLength={WEDDING_NAME_MAX_LENGTH} {...fieldAccessibility(name)} />
              {fieldError(name)}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className={styles.group} disabled={pending}>
        {!editing && <legend className={styles.eyebrow}>Wedding details</legend>}
        <div className={`${styles.fieldGrid} ${styles.scheduleGrid}`}>
          <label className={styles.field}>
            Wedding date
            <input name="primaryDate" type="date" defaultValue={initialDetails?.primaryDate} required {...fieldAccessibility("primaryDate")} />
            {fieldError("primaryDate")}
          </label>
          <label className={styles.field}>
            Time zone
            <select name="timezone" defaultValue={initialDetails?.timezone ?? DEFAULT_WEDDING_TIME_ZONE} {...fieldAccessibility("timezone")}>
              {timeZones.map((zone) => (
                <option value={zone} key={zone}>
                  {weddingTimeZoneLabel(zone)}
                </option>
              ))}
            </select>
            {fieldError("timezone")}
          </label>
        </div>
        <div className={styles.fieldGrid}>
          <label className={styles.field}>
            Wedding city or location
            <input name="location" defaultValue={initialDetails?.location?.city} placeholder="e.g. Udaipur" required={!editing || Boolean(initialDetails.location?.city)} maxLength={WEDDING_NAME_MAX_LENGTH} {...fieldAccessibility("location")} />
            {fieldError("location")}
          </label>
          <label className={styles.field}>
            Wedding title (optional)
            <input name="title" defaultValue={initialDetails?.title} maxLength={WEDDING_NAME_MAX_LENGTH} {...fieldAccessibility("title")} />
            {fieldError("title")}
          </label>
        </div>
      </fieldset>

      <label className={styles.field}>
        Description (optional)
        <textarea name="description" defaultValue={initialDetails?.description} maxLength={WEDDING_DESCRIPTION_MAX_LENGTH} rows={3} disabled={pending} {...fieldAccessibility("description")} />
        {fieldError("description")}
      </label>

      {error && <p className={styles.fieldError} role="alert">{error.message}</p>}
      {editing ? (
        <div className={styles.editActions}>
          <button className={styles.submit} type="submit" disabled={pending}>{pending ? "Saving…" : "Save changes"}</button>
          {pending ? <button className={styles.secondaryAction} type="button" disabled>Cancel</button> :
            <Link className={styles.secondaryAction} href="/wedding">Cancel</Link>}
        </div>
      ) : (
        <button className={styles.submit} type="submit" disabled={pending}>{pending ? "Creating wedding…" : "Create wedding"}</button>
      )}
    </form>
  );
}
