import { HomeAccountLink } from "./home-account-link";
import { WorkspacePreview } from "./workspace-preview";

export function HomeHero() {
  return (
    <section className="home-container home-hero" aria-labelledby="homepage-title">
      <div className="hero-copy">
        <h1 id="homepage-title">Plan beautifully.<br /><span>Celebrate effortlessly.</span></h1>
        <p>Bring your wedding plans together. Organize events, guests, tasks, expenses, invitations, and your wedding website in one shared workspace.</p>
        <div className="hero-actions">
          <HomeAccountLink prominent />
        </div>
      </div>
      <WorkspacePreview />
    </section>
  );
}
