import { useState, type FormEvent } from "react";
import { localParts, toInstant } from "@/modules/events/event";
import { priorities, statuses, type Choices, type Task } from "@/modules/tasks/task";
import ui from "../events/events.module.css";
import styles from "./tasks.module.css";

export function TaskForm({ task, choices, zone, save, busy }: {
  task?: Task; choices: Choices; zone: string; save: (fields: Record<string, unknown>) => void; busy: boolean;
}) {
  const [error, setError] = useState("");
  const original = task?.dueDate ? localParts(task.dueDate, zone).day : "";
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const title = String(data.get("title")).trim();
    if (!title) {
      setError("Enter a task title.");
      form.querySelector("input")?.focus();
      return;
    }
    const date = String(data.get("dueDate"));
    const dueDate = date === original ? task?.dueDate ?? null : date ? toInstant(date, "00:00", zone) : null;
    if (date && !dueDate) {
      setError("Choose a date with a valid midnight in the wedding time zone.");
      form.querySelector<HTMLInputElement>("[name=dueDate]")?.focus();
      return;
    }
    setError("");
    save({ title, description: data.get("description"), priority: data.get("priority"), status: data.get("status"),
      assignedMembershipId: data.get("assignedMembershipId") || null, eventId: data.get("eventId") || null, dueDate });
  }

  return (
    <form id="task-form" onSubmit={submit} className={ui.form}>
      <fieldset disabled={busy}>
        <label>Title *
          <input name="title" required maxLength={200} defaultValue={task?.title} placeholder="What needs doing?" />
        </label>
        <label>Description <span>(Optional)</span>
          <textarea name="description" rows={3} maxLength={2000} defaultValue={task?.description} />
        </label>
        <label>Assign to
          <select name="assignedMembershipId" defaultValue={task?.assignedMembershipId ?? ""}>
            <option value="">Unassigned</option>
            {task?.assignedMembershipId && !task.assignee && <option value={task.assignedMembershipId}>Former member</option>}
            {choices.members.map(member => <option key={member.membershipId} value={member.membershipId}>
              {member.name} ({member.role === "ADMIN" ? "Admin" : "Manager"})
            </option>)}
          </select>
        </label>
        <label>Related event
          <select name="eventId" defaultValue={task?.eventId ?? ""}>
            <option value="">General wedding</option>
            {task?.eventId && !task.event && <option value={task.eventId}>Unavailable event</option>}
            {choices.events.filter(event => !event.archivedAt || event.id === task?.eventId).map(event =>
              <option key={event.id} value={event.id}>{event.name}{event.archivedAt && " (archived)"}</option>)}
          </select>
        </label>
        <label>Due date <span>(Optional)</span>
          <input type="date" name="dueDate" defaultValue={original} min="0001-01-01" max="9999-12-31" />
        </label>
        <small>Wedding time zone · {zone.replaceAll("_", " ")}</small>
        <fieldset className={styles.priority}>
          <legend>Priority</legend>
          {Object.entries(priorities).map(([value, label]) => (
            <label key={value}><input type="radio" name="priority" value={value}
              defaultChecked={(task?.priority ?? "MEDIUM") === value} />{label}</label>
          ))}
        </fieldset>
        <label>Status
          <select name="status" defaultValue={task?.status ?? "TODO"}>
            {Object.entries(statuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        {error && <p role="alert">{error}</p>}
      </fieldset>
    </form>
  );
}
