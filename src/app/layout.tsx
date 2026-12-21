import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, DM_Sans, Great_Vibes } from "next/font/google";
import "./globals.css";

const display = Cormorant_Garamond({ subsets: ["latin"], weight: ["500", "600", "700"], style: ["normal", "italic"], variable: "--font-display", display: "swap" });
const body = DM_Sans({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-body", display: "swap" });
const script = Great_Vibes({ subsets: ["latin"], weight: "400", variable: "--font-script", display: "swap" });

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Colour My Story: The Personalised Journal You Colour, Plan & Remember",
    template: "%s · Colour My Story",
  },
  description:
    "A personalised 2027 journal that combines a planner, vision journal, memory book and colouring book, featuring your own photos as colouring sketches. Help us create it.",
  keywords: ["personalised journal", "2027 planner", "colouring journal", "goal planner Ghana", "gratitude journal", "memory book", "vision journal"],
  openGraph: {
    type: "website",
    siteName: "Colour My Story",
    images: [{ url: "/images/og-image.jpg", width: 1200, height: 630, alt: "Colour My Story personalised colouring journal" }],
  },
  twitter: { card: "summary_large_image" },
  icons: { icon: "/favicon.ico" },
};

export const viewport: Viewport = { themeColor: "#fbf7f0", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${script.variable}`}>
      <body>{children}</body>
    </html>
  );
}
