import { Icon } from "./icon";

const features = [
  { label: "Event management", icon: "calendar", title: "Ceremony calendar & timelines", description: "Keep dates, venues, and schedules together across a multi-day celebration.", examples: ["Haldi & Mehendi", "Sangeet Night", "Wedding & Reception"] },
  { label: "Task planning", icon: "check", title: "Clear checklists", description: "Give each task an owner and a due date so everyone knows what to do next.", examples: ["Finalize menu · Done", "Confirm décor · Due Fri"] },
  { label: "Guest management", icon: "users", title: "RSVP tracking", description: "Choose which events each party is invited to and track how many guests confirm.", examples: ["Kapoor family · Confirmed", "Ananya Sharma · Pending"] },
  { label: "Expense tracking", icon: "wallet", title: "Wedding expenses", description: "Track what you’ve spent or committed across wedding events and vendors.", examples: ["Venue · ₹14.2L", "Décor · ₹5.8L", "Photography · ₹4.8L"] },
  { label: "Vendor management", icon: "store", title: "Vendor contacts & details", description: "Keep vendor contact information and notes in one place.", examples: [] },
  { label: "Digital invitations", icon: "mail", title: "Personalized invites with RSVP", description: "Share invitation links that show each guest the events they’re invited to.", examples: [] },
] as const;

export function PlanningFeatures() {
  return (
    <section className="home-section home-tinted" id="features">
      <div className="home-container">
        <p className="home-label">Planning workspace</p>
        <h2>Every detail. One beautifully organized space.</h2>
        <p className="home-section-intro">From your first checklist to the final celebration, keep your plans together.</p>
        <div className="feature-grid">
          {features.map(({ label, icon, title, description, examples }) => (
            <article className="home-card feature-card" key={title}>
              <div className="feature-top"><span className="home-chip">{label}</span><Icon name={icon} /></div>
              <h3>{title}</h3>
              <p>{description}</p>
              {examples.length > 0 && (
                <ul className="feature-examples">
                  {examples.map((example) => <li key={example}>{example}</li>)}
                </ul>
              )}
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
