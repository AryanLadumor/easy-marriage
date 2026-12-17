import { Icon } from "@/components/home/icon";
import { due, eventLabel, initials, owner, priorities, statuses, type Status, type Task } from "@/modules/tasks/task";
import ui from "../events/events.module.css";
import styles from "./tasks.module.css";

export type Panel = { mode: "create" | "filters"; task?: undefined } | { mode: "view" | "edit" | "delete"; task: Task };

export function TaskCard({ task, zone, today, open, change, busy }: {
  task: Task; zone: string; today: string; open: (panel: Panel) => void;
  change: (status: Status) => void; busy: boolean;
}) {
  const completed = task.status === "COMPLETED";
  const deadline = due(task, zone, today);
  const role = task.assignee?.role === "ADMIN" ? "Admin" : "Manager";
  return (
    <article className={styles.card} data-completed={completed}>
      <button className={styles.check} disabled={busy} onClick={() => change(completed ? "TODO" : "COMPLETED")}
        aria-label={(completed ? "Reopen " : "Complete ") + task.title}>
        <span>{completed && "✓"}</span>
      </button>
      <div className={styles.info}>
        <div className={styles.title}>
          <h3>{task.title}</h3>
          <div className={styles.tags}>
            <span data-priority={task.priority}>{priorities[task.priority]} priority</span>
            {deadline.overdue && <span className={styles.late}>Overdue</span>}
          </div>
        </div>
        <div className={styles.meta}>
          <span><b>{initials(task)}</b>{owner(task)}{task.assignee && " (" + role + ")"}</span>
          <span><Icon name="calendar" />{eventLabel(task)}</span>
          <span className={deadline.overdue ? styles.late : undefined}>{deadline.label}</span>
        </div>
      </div>
      <div className={styles.controls}>
        <select aria-label={"Status for " + task.title} value={task.status} disabled={busy} data-status={task.status}
          onChange={e => change(e.target.value as Status)}>
          {Object.entries(statuses).map(([value, label]) => <option value={value} key={value}>{label}</option>)}
        </select>
        <button disabled={busy} className={ui.secondary} onClick={() => open({ mode: "view", task })}>Details</button>
      </div>
      <details className={ui.actions}
        onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) e.currentTarget.open = false; }}
        onKeyDown={e => { if (e.key === "Escape") { e.currentTarget.open = false; e.currentTarget.querySelector("summary")?.focus(); } }}>
        <summary aria-label={"Actions for " + task.title}>•••</summary>
        <div>{(["edit", "delete"] as const).map(mode => (
          <button key={mode} disabled={busy} onMouseDown={e => e.preventDefault()} onClick={e => {
            e.currentTarget.closest("details")!.open = false;
            open({ mode, task });
          }}>{mode === "edit" ? "Edit task" : "Delete task"}</button>
        ))}</div>
      </details>
    </article>
  );
}
