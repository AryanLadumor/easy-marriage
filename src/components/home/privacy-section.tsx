import { Icon } from "./icon";

const privacy = [
  { title: "Private guest information", icon: "shield", description: "Guest contact details and RSVP records stay out of the public website." },
  { title: "Personal invitation links", icon: "link", description: "Guests use their own links to see the details shared with them." },
  { title: "Controlled gallery access", icon: "photo", description: "Private galleries are available to authorized guests." },
  { title: "Role-based access", icon: "lock", description: "Admins and Managers can plan together. Admins control member access." },
] as const;

export function PrivacySection() {
  return (
    <section className="home-section" id="privacy">
      <div className="home-container privacy-layout">
        <div><p className="home-label">Privacy</p><h2>Your wedding. Your people. Your privacy.</h2></div>
        <div className="privacy-grid">
          {privacy.map(({ title, icon, description }) => (
            <article key={title}><Icon name={icon} /><div><h3>{title}</h3><p>{description}</p></div></article>
          ))}
        </div>
      </div>
    </section>
  );
}
