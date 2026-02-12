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
          href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500&family=Outfit:wght@300;400;500;600;700&family=Space+Grotesk:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="font-body antialiased">
        <Providers>
          <Nav />
          <main className="max-w-7xl mx-auto px-6 py-10">{children}</main>
        </Providers>
      </body>
    </html>
  );
}

function Nav() {
  return (
    <nav className="border-b border-white/[0.06] bg-[#050507]/80 backdrop-blur-xl sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
        <a href="/" className="flex items-center gap-3 group">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-600 to-cyan-500 flex items-center justify-center text-white text-xs font-bold shadow-lg shadow-violet-500/20 group-hover:shadow-violet-500/40 transition-shadow">
            L
          </div>
          <span className="font-display text-lg font-bold tracking-tight text-white">
            Ledger
          </span>
          <span className="text-[10px] font-mono text-violet-400/60 bg-violet-500/10 px-1.5 py-0.5 rounded-md border border-violet-500/10">
            v1
          </span>
        </a>
        <div className="flex items-center gap-1">
          <NavLink href="/"          label="Agents"    icon="◆" />
          <NavLink href="/new-task"  label="New Task"  icon="+" />
          <NavLink href="/dashboard" label="Dashboard" icon="◎" />
          <NavLink href="/dev"       label="Developer" icon="⌘" />
        </div>
      </div>
    </nav>
  );
}

function NavLink({ href, label, icon }: { href: string; label: string; icon: string }) {
  return (
    <a
      href={href}
      className="text-xs font-display font-medium tracking-wide text-slate-500 hover:text-white px-3.5 py-2 rounded-lg hover:bg-white/[0.04] border border-transparent hover:border-white/[0.06] transition-all"
    >
      <span className="mr-1.5 opacity-40">{icon}</span>
      {label}
    </a>
  );
}
