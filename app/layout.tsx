import type { Metadata, Viewport } from "next";
import { Newsreader, Onest } from "next/font/google";
import "./globals.css";

const display = Newsreader({ subsets: ["latin"], style: ["normal"], variable: "--font-display", axes: ["opsz"] });
const sans = Onest({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-sans" });

export const metadata: Metadata = {
  title: { default: "Signnlo: find local clients who need you this week", template: "%s · Signnlo" },
  description: "Signnlo searches Colorado businesses live, checks their websites on the spot and tells you who needs marketing help now, why, and how to start the conversation.",
  icons: { icon: "/brand/a-app-icon.svg" },
};

export const viewport: Viewport = { colorScheme: "light", themeColor: "#F5F6FA" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable}`}>
      <head><meta name="color-scheme" content="light" /></head>
      <body className="sg-root">{children}</body>
    </html>
  );
}
