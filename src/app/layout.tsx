import type { Metadata, Viewport } from "next";
import { Caveat, Cormorant_Garamond, Manrope, Parisienne } from "next/font/google";
import "./globals.css";

const display = Cormorant_Garamond({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  style: ["normal", "italic"],
});

const sans = Manrope({
  variable: "--font-sans",
  subsets: ["latin"],
});

const script = Parisienne({
  variable: "--font-script",
  subsets: ["latin"],
  weight: "400",
});

const hand = Caveat({
  variable: "--font-hand",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "A birthday surprise, just for you",
  description: "Someone has prepared something special for you.",
};

export const viewport: Viewport = {
  themeColor: "#080B1A",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable} ${script.variable} ${hand.variable} antialiased`}>
      <body>{children}</body>
    </html>
  );
}
