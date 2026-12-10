import { BrandLink } from "@/components/brand-link";
import { EarlyAccess } from "./early-access";
import { HomeAccountLink } from "./home-account-link";
import { Icon } from "./icon";

const navigation = [
  ["Features", "#features"],
  ["How it works", "#how-it-works"],
  ["Wedding website", "#wedding-website"],
  ["FAQ", "#faq"],
] as const;

function NavigationLinks() {
  return (
    <>
      {navigation.map(([label, href]) => <a key={href} href={href}>{label}</a>)}
      <HomeAccountLink />
    </>
  );
}

export function HomeHeader() {
  return (
    <header className="home-header">
      <div className="home-container home-header-inner">
        <BrandLink className="home-brand" href="#top" />
        <nav className="home-desktop-nav" aria-label="Main navigation"><NavigationLinks /></nav>
        <EarlyAccess />
        <details className="home-mobile-nav">
          <summary><Icon name="menu" /><span className="sr-only">Menu</span></summary>
          <nav aria-label="Mobile navigation"><NavigationLinks /></nav>
        </details>
      </div>
    </header>
  );
}

export function HomeFooter() {
  return (
    <footer className="home-footer">
      <div className="home-container home-footer-inner">
        <BrandLink className="home-brand" href="#top" />
        <nav aria-label="Footer navigation"><NavigationLinks /></nav>
      </div>
    </footer>
  );
}
