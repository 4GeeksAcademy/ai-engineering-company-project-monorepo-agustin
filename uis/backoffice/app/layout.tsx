import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Brasaland Backoffice",
  description: "Brasaland internal operations dashboard.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {/* ── Header ─────────────────────────────────────────── */}
        <header className="border-b border-[#e5e0d8] bg-white">
          <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-3">
            <div className="flex items-center gap-3">
              <span className="text-xl font-bold tracking-tight text-[#b91c1c]">
                Brasaland
              </span>
              <span className="text-sm text-[#8b7355]">|</span>
              <span className="text-sm font-medium text-[#5c4033]">
                Backoffice
              </span>
            </div>
            <nav className="flex items-center gap-6 text-sm text-[#5c4033]">
              <a
                href="/incidents"
                className="font-medium text-[#b91c1c] underline underline-offset-4"
              >
                Incident Analyzer
              </a>
            </nav>
          </div>
        </header>

        {/* ── Page content ───────────────────────────────────── */}
        <main className="flex-1">{children}</main>

        {/* ── Footer ─────────────────────────────────────────── */}
        <footer className="border-t border-[#e5e0d8] bg-white py-4 text-center text-xs text-[#8b7355]">
          Brasaland Digital — Internal Tool
        </footer>
      </body>
    </html>
  );
}
