import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Header } from "@/components/Header";
import { HeroNav } from "@/components/HeroNav";

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
  "http://localhost:3000";

export const viewport: Viewport = {
  themeColor: "#071330",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Royal Bhutan — Lottery Results Today, Charts & History",
    template: "%s | Royal Bhutan",
  },
  description:
    "Check Royal Bhutan 5-digit lottery results by date and draw timing, search winning numbers, browse monthly charts, and download result PDFs.",
  keywords: [
    "Royal Bhutan",
    "Royal Bhutan Lottery Results",
    "Royal Bhutan Result Today",
    "5 digit lottery results",
    "Royal Bhutan monthly chart",
    "Royal Bhutan previous results",
  ],
  openGraph: {
    title: "Royal Bhutan — Lottery Results Platform",
    description:
      "Today's Royal Bhutan 5-digit winning numbers, previous draw archive, monthly charts, and PDF downloads.",
    type: "website",
    siteName: "Royal Bhutan",
    locale: "en_IN",
  },
  twitter: {
    card: "summary_large_image",
    title: "Royal Bhutan — Lottery Results",
    description:
      "Date-wise Royal Bhutan 5-digit lottery results, search, charts, and downloads.",
  },
  icons: {
    icon: [{ url: "/images/royal-bhutan-logo.jpg", type: "image/jpeg" }],
    apple: [{ url: "/images/royal-bhutan-logo.jpg" }],
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col relative bg-rb-navy-deep text-white">
        {/* Fixed decorative background artwork */}
        <div aria-hidden="true" className="fixed-bg-wallpaper">
          <div className="fixed-bg-artwork" />
        </div>

        {/* Foreground shell */}
        <div className="relative z-10 flex flex-col min-h-screen">
          <Header />
          <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-5 sm:py-8 pb-10 flex flex-col justify-start">
            <HeroNav />
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}
