import { SITE_URL } from "@/lib/site";
import type { Metadata, Viewport } from "next";
// Fonts are bundled with the site (Fontsource), so builds never depend on reaching Google Fonts.
import "@fontsource/fraunces/latin-500.css";
import "@fontsource/fraunces/latin-500-italic.css";
import "@fontsource/fraunces/latin-600.css";
import "@fontsource/fraunces/latin-600-italic.css";
import "@fontsource/fraunces/latin-700.css";
import "@fontsource/fraunces/latin-700-italic.css";
import "@fontsource/fraunces/latin-800.css";
import "@fontsource/fraunces/latin-800-italic.css";
import "@fontsource/dm-sans/latin-400.css";
import "@fontsource/dm-sans/latin-500.css";
import "@fontsource/dm-sans/latin-600.css";
import "@fontsource/dm-sans/latin-700.css";
import "@fontsource/pacifico/latin-400.css";
import "./globals.css";



export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Color Me: The Personalised Journal You Colour, Plan & Remember",
    template: "%s · Color Me",
  },
  description:
    "A personalised 2027 journal that combines a planner, vision journal, memory book and colouring book, featuring your own photos as colouring sketches. Help us create it.",
  keywords: ["personalised journal", "2027 planner", "colouring journal", "goal planner Ghana", "gratitude journal", "memory book", "vision journal"],
  openGraph: {
    type: "website",
    siteName: "Color Me",
    images: [{ url: "/images/og-image.jpg?v=2", width: 1200, height: 630, alt: "Color Me personalised colouring journal" }],
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#e8197d", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
