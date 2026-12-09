import { Icon } from "./icon";

const workspaceNavigation = [
  ["Overview", "grid"], ["Events", "calendar"], ["Tasks", "check"],
  ["Guests", "users"], ["Expenses", "wallet"], ["Vendors", "store"],
  ["Invitations", "mail"], ["Wedding website", "globe"],
] as const;

const events = [
  ["Haldi Ceremony", "Courtyard Lawn · 10:00 AM", "Nov 18"],
  ["Mehendi", "Garden Pavilion · 4:00 PM", "Nov 18"],
  ["Sangeet Night", "Grand Ballroom · 7:30 PM", "Nov 19"],
  ["Wedding Ceremony", "Lakefront Mandap · 11:15 AM", "Nov 20"],
  ["Reception", "Crystal Terrace · 8:00 PM", "Nov 20"],
] as const;

export function WorkspacePreview() {
  return (
    <section className="workspace-preview" aria-label="Sample wedding workspace">
      <div className="preview-toolbar">
        <span className="preview-dots" aria-hidden="true"><i /><i /><i /></span>
        <span className="preview-tag"><Icon name="lock" /> Workspace preview</span>
        <span className="preview-tag">Fictional example</span>
      </div>
      <div className="preview-frame">
        <aside className="preview-sidebar" aria-label="Example workspace sections">
          <div className="preview-identity">
            <span className="preview-avatar" aria-hidden="true">A&amp;M</span>
            <span><strong>Aarav &amp; Meera</strong><small>Udaipur · Nov 18–20</small></span>
          </div>
          <ul>
            {workspaceNavigation.map(([label, icon]) => (
              <li key={label}><Icon name={icon} />{label}</li>
            ))}
          </ul>
        </aside>
        <div className="preview-content">
          <div className="preview-heading">
            <div><p className="home-label">Workspace overview</p><h2>Aarav &amp; Meera’s Wedding</h2></div>
            <span className="home-chip">5 events</span>
          </div>
          <dl className="preview-metrics">
            <div><dt>Tasks completed</dt><dd><span className="metric-value">48 <small>/ 62</small></span><span className="metric-caption">77% complete</span></dd></div>
            <div><dt>Confirmed guests</dt><dd><span className="metric-value">312</span><span className="metric-caption">48 awaiting reply</span></dd></div>
            <div><dt>Recorded payments</dt><dd><span className="metric-value">₹24.8L</span><span className="metric-caption">Completed vendor payments</span></dd></div>
          </dl>
          <div className="preview-panels">
            <section className="preview-panel">
              <h3>Upcoming wedding events</h3>
              <ul className="preview-event-list">
                {events.map(([title, details, date]) => (
                  <li key={title}><span><strong>{title}</strong><small>{details}</small></span><span>{date}</span></li>
                ))}
              </ul>
            </section>
            <section className="preview-panel preview-activity">
              <h3>Recent activity</h3>
              <ul>
                <li><Icon name="check" /><span>Floral décor payment recorded<small>14 minutes ago</small></span></li>
                <li><Icon name="mail" /><span>12 guests replied to Sangeet Night<small>1 hour ago</small></span></li>
                <li><Icon name="globe" /><span>Wedding website published<small>Yesterday</small></span></li>
              </ul>
            </section>
          </div>
        </div>
      </div>
    </section>
  );
}
