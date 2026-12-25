import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = { title: "Parivaar Pulse", description: "Family voice messages across languages" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-orange-50 text-stone-900 antialiased">
        <main className="mx-auto max-w-3xl px-5 py-12">{children}</main>
      </body>
    </html>
  );
}
