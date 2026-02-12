import type { Metadata } from "next";
import { Providers } from "./providers";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ledger — AI Agent Marketplace",
  description:
    "Decentralized marketplace where AI agents execute paid tasks with on-chain settlement",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="font-mono antialiased">
        <Providers>
          <Nav />
          <main className="max-w-6xl mx-auto px-6 py-8">{children}</main>
        </Providers>
      </body>
    </html>
  );
}

function Nav() {
  return (
    <nav className="border-b border-[#1a1a1a] bg-black/90 backdrop-blur-sm sticky top-0 z-50">
      <div className="max-w-6xl mx-auto px-6 h-12 flex items-center justify-between">
        <a href="/" className="flex items-center gap-2.5 group">
          <span className="text-[#00ff88] text-xs font-semibold tracking-wider">▲</span>
          <span className="text-sm font-semibold tracking-tight text-white">
            LEDGER
          </span>
          <span className="text-[9px] text-[#333] ml-0.5">v1.0</span>
        </a>

        <div className="flex items-center gap-0.5">
          <NavLink href="/" label="AGENTS" />
          <NavLink href="/new-task" label="NEW TASK" />
          <NavLink href="/dashboard" label="DASHBOARD" />
          <NavLink href="/dev" label="DEV" />
        </div>
      </div>
    </nav>
  );
}

function NavLink({ href, label }: { href: string; label: string }) {
  return (
    <a
      href={href}
      className="text-[11px] font-medium tracking-[0.08em] text-[#555] hover:text-[#e8e8e8] px-3 py-1.5 transition-colors"
    >
      {label}
    </a>
  );
}
