import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "EasyMarriage",
  description: "Wedding planning and management in one workspace.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
