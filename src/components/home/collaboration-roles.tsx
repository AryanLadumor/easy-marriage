import { Icon } from "./icon";

const roles = [
  { title: "Bride & Groom", icon: "heart", description: "Set up your wedding, invite organizers, and make decisions together.", label: "Wedding admins" },
  { title: "Organizers", icon: "users", description: "Coordinate events, tasks, vendors, expenses, and guest lists in a shared workspace.", label: "Family & planners" },
  { title: "Guests", icon: "mail", description: "Open a personal invitation, RSVP to events, and see the details shared with you.", label: "No account required" },
] as const;

export function CollaborationRoles() {
  return (
    <section className="home-section home-tinted" id="roles">
      <div className="home-container">
        <p className="home-label">Who it’s for</p>
        <h2>Bring everyone together.</h2>
        <div className="three-column home-section-grid">
          {roles.map(({ title, icon, description, label }) => (
            <article className="home-card role-card" key={title}>
              <span className="home-icon-tile"><Icon name={icon} /></span>
              <h3>{title}</h3><p>{description}</p>
              <span className="home-chip">{label}</span>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
