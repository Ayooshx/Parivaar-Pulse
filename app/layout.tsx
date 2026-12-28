import type { Metadata } from "next";
import { Lato, Newsreader } from "next/font/google";
import "./globals.css";

const lato = Lato({ subsets: ["latin"], weight: ["400", "700"], variable: "--font-lato" });
const newsreader = Newsreader({ subsets: ["latin"], variable: "--font-newsreader" });

export const metadata: Metadata = { title: "Parivaar Pulse", description: "Family voice messages across languages" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${lato.variable} ${newsreader.variable}`}>
      <body className="min-h-screen bg-orange-50 font-sans text-stone-900 antialiased">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-full focus:bg-orange-800 focus:px-4 focus:py-2 focus:text-white">Skip to content</a>
        <main id="main" className="mx-auto max-w-5xl px-4 py-6 pb-44 sm:px-6 md:pb-28">{children}</main>
      </body>
    </html>
  );
}
