import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Ledge · Good Partner design system", template: "%s · Ledge" },
  description: "Ledge, the Good Partner design system: blush paper, navy ink, one lavender action, six dimension colours, one tabletop.",
  icons: { icon: "/ledge/logo.png" },
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
