const steps = [
  ["Create your wedding", "Set up your workspace and add your events."],
  ["Plan together", "Invite wedding members and coordinate tasks, guests, vendors, and expenses."],
  ["Celebrate effortlessly", "Share invitations, publish your wedding website, and welcome guests."],
] as const;

export function HowItWorks() {
  return (
    <section className="home-section" id="how-it-works">
      <div className="home-container">
        <p className="home-label">How it works</p>
        <h2>From planning to celebrating, made simple.</h2>
        <ol className="three-column home-section-grid home-steps">
          {steps.map(([title, description], index) => (
            <li key={title}><span>{index + 1}</span><div><h3>{title}</h3><p>{description}</p></div></li>
          ))}
        </ol>
      </div>
    </section>
  );
}
