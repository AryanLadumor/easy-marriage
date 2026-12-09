import { CollaborationRoles } from "@/components/home/collaboration-roles";
import { GuestExperience } from "@/components/home/guest-experience";
import { HomeClosing } from "@/components/home/home-closing";
import { HomeFaq } from "@/components/home/home-faq";
import { HomeFooter, HomeHeader } from "@/components/home/home-navigation";
import { HomeHero } from "@/components/home/home-hero";
import { HowItWorks } from "@/components/home/how-it-works";
import { PlanningFeatures } from "@/components/home/planning-features";
import { PrivacySection } from "@/components/home/privacy-section";
import { WeddingWebsitePreview } from "@/components/home/wedding-website-preview";

export default function HomePage() {
  return (
    <div className="home-page" id="top">
      <a className="home-skip" href="#main-content">Skip to content</a>
      <HomeHeader />
      <main id="main-content">
        <HomeHero />
        <PlanningFeatures />
        <WeddingWebsitePreview />
        <CollaborationRoles />
        <HowItWorks />
        <GuestExperience />
        <PrivacySection />
        <HomeFaq />
        <HomeClosing />
      </main>
      <HomeFooter />
    </div>
  );
}
