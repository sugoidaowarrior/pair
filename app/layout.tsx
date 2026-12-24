import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { IBM_Plex_Mono, Instrument_Serif, Inter } from "next/font/google";
import "./globals.css";
import "./theme.css";
import "./dashboard.css";
import "./token.css";
import "./agents.css";
import "./docs.css";
import { getSession } from "@/lib/auth";
import { HeaderGate } from "@/components/header-gate";
import { SiteHeader } from "@/components/site-header";
import { WalletBootstrap } from "@/components/wallet-bootstrap";
import { AgentHeartbeat } from "@/components/agent-heartbeat";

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
  title: "PAIR / USDC fundraising with a test stock pool on Base",
  description:
    "A launchpad on Base where founders raise USDC against a working product and seed a test stock pool at finalize. Zero upfront cash, proof gated tranches, and a room with the founder.",
  openGraph: {
    title: "PAIR / USDC fundraising with a test stock pool on Base",
    description:
      "Ship the build. Then raise. A USDC raise with a test stock pool, zero upfront cash, and proof gated tranches.",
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
    <html lang="en" className={`${sans.variable} ${mono.variable} ${instrument.variable}`} suppressHydrationWarning>
      <body>
        <script
          dangerouslySetInnerHTML={{
            __html:
              'try{var t=localStorage.getItem("pair-theme");if(t==="light"||t==="dark"){document.documentElement.dataset.theme=t}}catch(e){}'
          }}
        />
        <HeaderGate>
          <SiteHeader session={session} />
        </HeaderGate>
        <WalletBootstrap sub={session?.sub ?? null} />
        <AgentHeartbeat active={Boolean(session)} />
        {children}
      </body>
    </html>
  );
}
