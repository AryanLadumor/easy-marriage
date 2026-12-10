import { WeddingSession } from "@/components/wedding/wedding-session";

export default function WeddingLayout({ children }: { children: React.ReactNode }) {
  return <>{children}<WeddingSession /></>;
}
