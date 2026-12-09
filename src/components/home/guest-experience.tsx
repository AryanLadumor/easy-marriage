import Image from "next/image";
import { Icon } from "./icon";

const guestFeatures = [
  { title: "Personalized digital invitation", icon: "mail", description: "Guests see the events they’re invited to." },
  { title: "Event-specific RSVP", icon: "check", description: "Guests can respond to each event through their invitation." },
  { title: "QR guest check-in", icon: "qr", description: "Organizers can check in guests at the venue." },
  { title: "Wedding livestream", icon: "video", description: "Share an available YouTube livestream for an event." },
  { title: "Private photo gallery", icon: "photo", description: "Share selected photos with authorized guests." },
] as const;

// Match the .home-container width, gallery gap, and 540px breakpoint.
const galleryPhotoSizes =
  "(max-width: 540px) calc(100vw - 1.75rem), (max-width: 78.5rem) calc(50vw - 1.7rem), 37.55rem";

export function GuestExperience() {
  return (
    <section className="home-section home-tinted" id="guest-experience">
      <div className="home-container">
        <p className="home-label">Guest experience</p>
        <h2>A better experience for every guest.</h2>
        <div className="guest-grid home-section-grid">
          {guestFeatures.map(({ title, icon, description }) => (
            <article className="home-card guest-card" key={title}>
              <Icon name={icon} /><h3>{title}</h3><p>{description}</p>
            </article>
          ))}
        </div>
        <div className="guest-photos">
          <Image src="/home/floral.webp" alt="Indian wedding floral arrangements in cream and burgundy" width={1000} height={747} sizes={galleryPhotoSizes} />
          <Image src="/home/reception.webp" alt="A candlelit wedding reception table with cream linens" width={1000} height={747} sizes={galleryPhotoSizes} />
        </div>
      </div>
    </section>
  );
}
