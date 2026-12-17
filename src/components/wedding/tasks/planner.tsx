"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { localParts } from "@/modules/events/event";
import { due, eventLabel, owner, priorities, statuses, type Choices, type Summary, type Task, type TaskList } from "@/modules/tasks/task";
import { Mark, Sprig } from "../events/art";
import ui from "../events/events.module.css";
import { TaskCard, type Panel } from "./task-card";
import { TaskFilters } from "./task-filters";
import { TaskForm } from "./task-form";
import styles from "./tasks.module.css";

type Props = {
  weddingId: string; zone: string; bride: string; groom: string; city?: string; date: string;
  list: TaskList; summary: Summary; choices: Choices; today: string; filters: string; selected?: Task | null;
};

function Dialog({ mode, close, busy, children }: { mode: Panel["mode"]; close: () => void; busy: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = ref.current!;
    element.showModal();
    return () => element.close();
  }, []);
  const titles = { view: "Task details", create: "Create task", edit: "Edit task", delete: "Delete task?", filters: "Filters" };
  return (
    <dialog ref={ref} className={mode === "delete" ? ui.confirm : mode === "filters" ? styles.sheet : ui.drawer}
      aria-labelledby="task-dialog-title" onCancel={e => { e.preventDefault(); if (!busy) close(); }}>
      <header>
        <div><span className={ui.kicker}>Wedding tasks</span><h2 id="task-dialog-title">{titles[mode]}</h2></div>
        <button aria-label="Close" disabled={busy} onClick={close}>×</button>
      </header>
      {children}
    </dialog>
  );
}

function Progress({ summary }: { summary: Summary }) {
  const { total, completed, inProgress, overdue } = summary;
  const percent = total ? Math.round(completed / total * 100) : 0;
  return (
    <div className={styles.progress}>
      <div>
        <span><b>{total}</b>Total tasks</span>
        <span><b>{completed}</b>Completed</span>
        <span><b>{inProgress}</b>In progress</span>
        <span className={overdue ? styles.late : undefined}><b>{overdue}</b>Overdue</span>
      </div>
      <label>Overall progress <progress value={percent} max={100} /> {percent}%</label>
    </div>
  );
}

function Details({ task, zone, today }: { task: Task; zone: string; today: string }) {
  const deadline = due(task, zone, today);
  return (
    <>
      <div className={ui.banner}>
        <div><span>{statuses[task.status]}</span><h3>{task.title}</h3></div><Sprig />
      </div>
      <dl className={ui.details}>
        <div><dt>Priority</dt><dd>{priorities[task.priority]}</dd></div>
        <div><dt>Due date</dt><dd>{deadline.label}{deadline.overdue && " · Overdue"}</dd></div>
        <div><dt>Assigned to</dt><dd>{owner(task)}</dd></div>
        <div><dt>Related event</dt><dd>{eventLabel(task)}</dd></div>
        {task.description && <div><dt>Description</dt><dd>{task.description}</dd></div>}
      </dl>
    </>
  );
}

export function Planner({ weddingId, zone, bride, groom, city, date, list, summary, choices, today, filters, selected }: Props) {
  const router = useRouter();
  const [refreshing, transition] = useTransition();
  const [saving, setSaving] = useState(false);
  const busy = saving || refreshing;
  const [panel, setPanel] = useState<Panel | null>(selected ? { mode: "view", task: selected } : null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const query = new URLSearchParams(filters);
  const mine = query.get("mine") === "true";
  const completed = !mine && query.get("status") === "COMPLETED";
  const { page, totalPages, total } = list.pagination;
  const task = panel?.task;

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(""), 4000);
    return () => clearTimeout(timer);
  }, [message]);

  useEffect(() => {
    const timer = setInterval(() => {
      if (localParts(new Date().toISOString(), zone).day !== today) router.refresh();
    }, 60000);
    return () => clearInterval(timer);
  }, [today, zone, router]);

  function open(next: Panel | null) {
    setError("");
    setPanel(next);
    if (!next && selected !== undefined) window.history.replaceState(null, "", "/wedding/tasks" + (filters ? "?" + filters : ""));
  }

  function navigate(next: URLSearchParams) {
    open(null);
    const path = "/wedding/tasks" + (next.size ? "?" + next : "");
    transition(() => router.replace(path, { scroll: false }));
  }

  function paginate(value: number) {
    query.set("page", String(value));
    navigate(query);
    window.scrollTo(0, 0);
  }

  async function write(item: Task | undefined, fields?: Record<string, unknown>) {
    if (busy) return;
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/tasks" + (item ? "/" + item.id : ""), {
        method: !fields ? "DELETE" : item ? "PATCH" : "POST",
        headers: {
          "Content-Type": "application/json", "X-Expected-Wedding": weddingId + "/" + zone,
          ...(item && { "If-Match": '"' + item.updatedAt + '"' }),
        },
        body: fields && JSON.stringify(fields),
      });
      const result = await response.json();
      if (!response.ok) {
        setError(result.error?.message ?? "Unable to save. Please try again.");
        return;
      }
      open(null);
      setMessage(!fields ? "Task deleted" : !item ? "Task created" :
        fields.status === "COMPLETED" && item.status !== "COMPLETED" ? "Task completed" :
        item.status === "COMPLETED" && fields.status !== "COMPLETED" ? "Task reopened" : "Task updated");
      if (!item && filters) navigate(new URLSearchParams());
      else transition(() => router.refresh());
    } catch {
      setError("Couldn’t confirm the change. Check your connection and reload before retrying.");
    } finally {
      setSaving(false);
    }
  }

  const feedback = error && <div role="alert" className={ui.error}>{error}
    <button onClick={() => window.location.reload()}>Reload tasks</button>
  </div>;
  const reset = () => navigate(new URLSearchParams());
  const create = () => open({ mode: "create" });
  return (
    <section className={ui.schedule + " " + styles.planner} aria-busy={busy}>
      <div className={ui.intro}>
        <div>
          <span className={ui.kicker}>Wedding planning</span>
          <h1>Wedding Tasks</h1>
          <p>Every little detail, taken care of.</p>
          <p>{bride} <em>&amp;</em> {groom} · {date}{city && " · " + city}</p>
        </div>
        <Sprig />
        {summary.total > 0 && <button className={ui.primary} disabled={busy} onClick={create}><Mark name="CUSTOM" />Create task</button>}
      </div>
      {!panel && feedback}
      {selected === null && <p role="alert">This task is unavailable. <button onClick={reset}>View all tasks</button></p>}
      {!summary.total ? (
        <div className={ui.empty}>
          <Image src="/task-stationery.webp" loading="eager" width={360} height={269} alt="" />
          <h2>Every plan starts with one task.</h2>
          <p>Give each detail a due date and someone to take care of it.</p>
          <button className={ui.primary} disabled={busy} onClick={create}><Mark name="CUSTOM" />Create your first task</button>
        </div>
      ) : <>
        <Progress summary={summary} />
        <div className={styles.tabs}>
          <button aria-pressed={!mine && !completed} onClick={reset}>All tasks</button>
          <button aria-pressed={mine} onClick={() => navigate(new URLSearchParams("mine=true"))}>My tasks</button>
          <button aria-pressed={completed} onClick={() => navigate(new URLSearchParams("status=COMPLETED"))}>Completed</button>
        </div>
        <TaskFilters key={filters} choices={choices} query={query} apply={navigate} />
        <div className={styles.count}>
          <span>Showing {list.data.length} of {total} tasks</span>
          <button onClick={() => open({ mode: "filters" })}>☷ Filters</button>
        </div>
        {!list.data.length && <div className={ui.empty}>
          <h2>{mine && query.size === 1 ? "No tasks assigned to you" : "No matching tasks"}</h2>
          <button className={ui.secondary} onClick={reset}>Clear filters</button>
        </div>}
        {list.data.map(item => <TaskCard key={item.id} task={item} zone={zone} today={today} open={open}
          busy={busy} change={status => write(item, { status })} />)}
        {totalPages > 1 && <nav aria-label="Task pages" className={styles.pages}>
          <button disabled={page === 1 || busy} onClick={() => paginate(page - 1)}>Previous</button>
          <span>Page {page} of {totalPages}</span>
          <button disabled={page >= totalPages || busy} onClick={() => paginate(page + 1)}>Next</button>
        </nav>}
      </>}
      {panel && <Dialog key={panel.mode} mode={panel.mode} busy={busy} close={() => open(null)}>
        <div className={ui.body}>
          {panel.mode === "filters" ? <TaskFilters mobile choices={choices} query={query} apply={navigate} />
            : panel.mode === "view" ? <Details task={panel.task} zone={zone} today={today} />
            : panel.mode === "delete" ? <p><strong>{panel.task.title}</strong> will be permanently deleted from your wedding checklist. This cannot be undone.</p>
            : <TaskForm task={task} choices={choices} zone={zone} busy={busy} save={fields => write(task, fields)} />}
        </div>
        {feedback}
        <footer>
          {panel.mode === "filters" ? <>
            <button onClick={reset}>Clear all</button>
            <button className={ui.primary} form="mobile-filters">Apply filters</button>
          </> : panel.mode === "view" ? <>
            <button className={ui.secondary} disabled={busy} onClick={() => open({ mode: "edit", task: panel.task })}>Edit task</button>
            <button className={ui.primary} disabled={busy} onClick={() => write(task, { status: task?.status === "COMPLETED" ? "TODO" : "COMPLETED" })}>
              {task?.status === "COMPLETED" ? "Reopen task" : "Mark complete"}
            </button>
          </> : <>
            <button className={ui.secondary} disabled={busy} onClick={() => open(null)}>Cancel</button>
            {panel.mode === "delete"
              ? <button className={ui.primary + " " + styles.danger} disabled={busy} onClick={() => write(task)}>{busy ? "Deleting…" : "Delete task"}</button>
              : <button className={ui.primary} disabled={busy} form="task-form">{busy ? "Saving…" : task ? "Save changes" : "Create task"}</button>}
          </>}
        </footer>
      </Dialog>}
      <div role="status">{message && <div className={ui.toast}>{message}</div>}</div>
    </section>
  );
}
