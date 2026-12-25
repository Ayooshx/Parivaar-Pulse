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
        <main className="mx-auto max-w-5xl px-4 py-6 pb-28 sm:px-6 md:pb-12">{children}</main>
      </body>
    </html>
  );
}
