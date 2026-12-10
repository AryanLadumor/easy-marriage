import Image from "next/image";
import { Icon } from "./icon";

const guestFeatures = [
  { title: "Personalized digital invitation", icon: "mail", description: "Guests see the events they’re invited to." },
  { title: "RSVP by invitation", icon: "check", description: "Guests can respond for their party and confirm how many will attend." },
  { title: "Gallery QR code", icon: "qr", description: "Guests can scan a QR code to open the shared wedding gallery." },
  { title: "Wedding livestream", icon: "video", description: "Share a YouTube livestream on your wedding website." },
  { title: "Private photo gallery", icon: "photo", description: "Guests with the gallery link can view photos and upload their own when enabled." },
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
