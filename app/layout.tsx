import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Cormorant_Garamond, IBM_Plex_Mono, Inter } from "next/font/google";
import "./globals.css";
import { getSession } from "@/lib/auth";
import { SiteHeader } from "@/components/site-header";
import { WalletBootstrap } from "@/components/wallet-bootstrap";

const serif = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-serif",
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
    "A stock paired launchpad for products that already work. Founders raise against evidence, not a deck. Every investor enters the room.",
  openGraph: {
    title: "PAIR / Stock paired fundraising on Base",
    description:
      "Ship the build. Then raise. A stock paired launchpad for proof of build products.",
    images: [
      {
        url: "/art/foundations.jpg",
        width: 2000,
        height: 1125,
        alt: "Fallen classical columns and a carved capital in a warm sepia landscape"
      }
    ]
  }
};

export const viewport: Viewport = {
  themeColor: "#f7eddd"
};

export const dynamic = "force-dynamic";

export default async function RootLayout({ children }: { children: ReactNode }) {
  const session = await getSession();

  return (
    <html lang="en" className={`${serif.variable} ${sans.variable} ${mono.variable}`}>
      <body>
        <SiteHeader session={session} />
        <WalletBootstrap sub={session?.sub ?? null} />
        {children}
      </body>
    </html>
  );
}
