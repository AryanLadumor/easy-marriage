import { priorities, statuses, type Choices } from "@/modules/tasks/task";
import styles from "./tasks.module.css";

export function TaskFilters({ choices, query, mobile, apply }: {
  choices: Choices; query: URLSearchParams; mobile?: boolean; apply: (params: URLSearchParams) => void;
}) {
  function field(name: string, label: string, options: Record<string, string>) {
    return (
      <label>{label}
        <select name={name} defaultValue={query.get(name) ?? ""}>
          <option value="">All</option>
          {Object.entries(options).map(([id, text]) => <option key={id} value={id}>{text}</option>)}
        </select>
      </label>
    );
  }
  function filter(form: HTMLFormElement) {
    const next = new URLSearchParams(query);
    next.delete("page");
    for (const [name, value] of new FormData(form)) {
      if (value) next.set(name, String(value));
      else next.delete(name);
    }
    apply(next);
  }
  return (
    <form className={mobile ? styles.mobileFields : styles.fields} id={mobile ? "mobile-filters" : undefined}
      onSubmit={e => { e.preventDefault(); filter(e.currentTarget); }}
      onChange={e => { if (!mobile) filter(e.currentTarget); }}>
      {field("status", "Status", statuses)}
      {field("priority", "Priority", priorities)}
      {field("eventId", "Event", {
        none: "General wedding",
        ...Object.fromEntries(choices.events.map(event => [event.id, event.name + (event.archivedAt ? " (archived)" : "")])),
      })}
      {field("assignedMembershipId", "Assignee", {
        none: "Unassigned", ...Object.fromEntries(choices.members.map(m => [m.membershipId, m.name])),
      })}
      {!mobile && query.size > 0 && <button type="button" onClick={() => apply(new URLSearchParams())}>Clear all</button>}
    </form>
  );
}
