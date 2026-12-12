import type { Metadata, Viewport } from "next";
import { Fraunces, Geist, Geist_Mono } from "next/font/google";
import { SiteNav, MobileTabBar } from "@/components/site/SiteNav";
import { CommandPalette } from "@/components/site/CommandPalette";
import { Providers } from "@/components/site/Providers";
import { Footer } from "@/components/site/Footer";
import { InlineScript } from "@/components/site/InlineScript";
import { THEME_SCRIPT } from "@/lib/theme-script";
import "./globals.css";

const fraunces = Fraunces({ subsets: ["latin"], axes: ["opsz"], variable: "--font-fraunces", display: "swap" });
const geist = Geist({ subsets: ["latin"], variable: "--font-geist", display: "swap" });
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: "Fretwork — a guitar companion", template: "%s · Fretwork" },
  description: "Chords, scales, keys and ear training for guitar, on one neck you can hear.",
  openGraph: { siteName: "Fretwork", type: "website" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F4EFE6" },
    { media: "(prefers-color-scheme: dark)", color: "#0D0B09" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${fraunces.variable} ${geist.variable} ${geistMono.variable}`} suppressHydrationWarning>
      <head>
        {/* sets data-theme before first paint, so dark mode never flashes light */}
        <InlineScript html={THEME_SCRIPT} />
      </head>
      <body className="min-h-screen">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-accent focus:px-4 focus:py-2 focus:text-accent-ink">
          Skip to content
        </a>
        <SiteNav />
        <div id="main" className="relative z-[1]">
          {children}
        </div>
        <Footer />
        <MobileTabBar />
        <CommandPalette />
        <Providers />
      </body>
    </html>
  );
}
