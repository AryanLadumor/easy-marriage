import { Icon } from "./icon";

export function EarlyAccess({ arrow = false }: { arrow?: boolean }) {
  return (
    <button className="home-button home-button-primary" type="button" disabled>
      Request early access {arrow && <Icon name="arrow" />}
    </button>
  );
}
