import Image from "next/image";

export function WeddingWebsitePreview() {
  return (
    <section className="home-section" id="wedding-website">
      <div className="home-container">
        <p className="home-label">Wedding website</p>
        <h2>A wedding website, uniquely yours.</h2>
        <p className="home-section-intro">Choose a theme and create a home for your story, event details, and selected updates.</p>
        <div className="website-preview" aria-label="Sample wedding website themes and preview">
          <div className="theme-list">
            <p className="home-label">Themes</p>
            <ul><li>Classic Indian</li><li>Minimal Elegant</li><li>Modern Celebration</li></ul>
          </div>
          <div className="theme-preview">
            <Image src="/home/floral.webp" alt="" fill sizes="(max-width: 760px) 100vw, 65vw" />
            <div className="theme-preview-copy">
              <span className="home-label">Classic Indian · Sample</span>
              <h3>Aarav &amp; Meera</h3>
              <p>November 18–20 · Udaipur</p>
              <p>Join us for three days of celebrations by the lake.</p>
            </div>
          </div>
          <div className="theme-schedule">
            <p className="home-label">Sample schedule</p>
            <h3>Your events</h3>
            <ul><li>Haldi &amp; Mehendi</li><li>Sangeet Night</li><li>Wedding &amp; Reception</li></ul>
          </div>
        </div>
      </div>
    </section>
  );
}
