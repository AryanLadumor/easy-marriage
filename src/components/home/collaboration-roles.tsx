import { Icon } from "./icon";

const roles = [
  { title: "Admins", icon: "heart", description: "Set up your wedding, invite members, and manage their access.", label: "Wedding admins" },
  { title: "Managers", icon: "users", description: "Coordinate events, tasks, vendors, expenses, and guest lists in a shared workspace.", label: "Family & trusted friends" },
  { title: "Guests", icon: "mail", description: "Open a personal invitation, view your events, and RSVP for your party.", label: "No account required" },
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
