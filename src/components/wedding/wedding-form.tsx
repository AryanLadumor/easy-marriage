"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  DEFAULT_WEDDING_TIME_ZONE,
  WEDDING_NAME_MAX_LENGTH,
  type WeddingFieldErrors,
} from "@/modules/weddings/wedding-input";
import styles from "./wedding.module.css";

const fields = [
  { name: "brideName", label: "Bride’s name", placeholder: "e.g. Ananya" },
  { name: "groomName", label: "Groom’s name", placeholder: "e.g. Rohan" },
] as const;

type FormError = { message: string; fields?: WeddingFieldErrors };

export function WeddingForm({ timeZones }: { timeZones: string[] }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<FormError>();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const input = Object.fromEntries(new FormData(event.currentTarget));
    setPending(true);
    setError(undefined);

    try {
      const response = await fetch("/api/v1/weddings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      if (response.ok) {
        router.replace("/wedding?created=1");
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
      setError(failure ?? { message: "Couldn’t create your wedding. Try again shortly." });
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
        <legend className={styles.eyebrow}>Couple details</legend>
        <div className={styles.fieldGrid}>
          {fields.map(({ name, label, placeholder }) => (
            <label className={styles.field} key={name}>
              {label}
              <input name={name} placeholder={placeholder} required maxLength={WEDDING_NAME_MAX_LENGTH} {...fieldAccessibility(name)} />
              {fieldError(name)}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className={styles.group} disabled={pending}>
        <legend className={styles.eyebrow}>Wedding details</legend>
        <div className={`${styles.fieldGrid} ${styles.scheduleGrid}`}>
          <label className={styles.field}>
            Wedding date
            <input name="primaryDate" type="date" required {...fieldAccessibility("primaryDate")} />
            {fieldError("primaryDate")}
          </label>
          <label className={styles.field}>
            Time zone
            <select name="timezone" defaultValue={DEFAULT_WEDDING_TIME_ZONE} {...fieldAccessibility("timezone")}>
              {timeZones.map((zone) => (
                <option value={zone} key={zone}>
                  {zone === DEFAULT_WEDDING_TIME_ZONE ? "India Standard Time (Asia/Kolkata)" : zone.replaceAll("_", " ")}
                </option>
              ))}
            </select>
            {fieldError("timezone")}
          </label>
        </div>
      </fieldset>

      <fieldset className={styles.group} disabled={pending} aria-describedby={error?.fields?.ownRole ? "role-note error-ownRole" : "role-note"}>
        <legend className={styles.roleLegend}>
          <span className={styles.eyebrow}>Your admin role</span>
          Which admin role is yours?
        </legend>
        <div className={styles.roleGrid}>
          <label className={styles.roleChoice}><input type="radio" name="ownRole" value="bride" required /> Bride</label>
          <label className={styles.roleChoice}><input type="radio" name="ownRole" value="groom" required /> Groom</label>
        </div>
        <p className={styles.roleNote} id="role-note">You’ll be the first admin. The other admin can join later.</p>
        {fieldError("ownRole")}
      </fieldset>

      {error && <p className={styles.fieldError} role="alert">{error.message}</p>}
      <button className={styles.submit} type="submit" disabled={pending}>
        {pending ? "Creating wedding…" : "Create wedding"}
      </button>
    </form>
  );
}
