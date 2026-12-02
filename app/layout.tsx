import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { IBM_Plex_Mono, Instrument_Serif, Inter } from "next/font/google";
import "./globals.css";
import "./theme.css";
import { getSession } from "@/lib/auth";
import { SiteHeader } from "@/components/site-header";
import { WalletBootstrap } from "@/components/wallet-bootstrap";

const instrument = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-instrument",
  display: "swap"
});

const sans = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap"
});

const mono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
  display: "swap"
});

const baseUrl = process.env.APP_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(baseUrl),
  title: "PAIR / Stock paired fundraising on Base",
  description:
    "A stock paired launchpad for products that already work. Founders raise against evidence, not a deck. Every investor gets a room with the founder.",
  openGraph: {
    title: "PAIR / Stock paired fundraising on Base",
    description:
      "Ship the build. Then raise. A stock paired launchpad for proof of build products.",
    images: [
      {
        url: "/art/foundations.jpg",
        width: 2000,
        height: 1125,
        alt: "Fallen classical columns and an Ionic capital in a terracotta halftone landscape"
      }
    ]
  }
};

export const viewport: Viewport = {
  themeColor: "#f3e9d6"
};

export const dynamic = "force-dynamic";

export default async function RootLayout({ children }: { children: ReactNode }) {
  const session = await getSession();

  return (
    <html lang="en" className={`${sans.variable} ${mono.variable} ${instrument.variable}`}>
      <body>
        <SiteHeader session={session} />
        <WalletBootstrap sub={session?.sub ?? null} />
        {children}
      </body>
    </html>
  );
}
