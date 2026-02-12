const APP_URL = 'http://localhost:3001'

export default function Navbar() {
  return (
    <nav className="fixed top-0 left-0 right-0 z-50 border-b border-white/[0.04]"
         style={{ background: 'rgba(7,7,10,0.75)', backdropFilter: 'blur(24px)', WebkitBackdropFilter: 'blur(24px)' }}>
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
        {/* Logo */}
        <a href="#" className="flex items-center gap-3 group">
          <div className="w-8 h-8 rounded-lg bg-lime flex items-center justify-center text-void text-xs font-bold font-display
                          shadow-[0_0_20px_-4px_rgba(200,255,0,0.3)] group-hover:shadow-[0_0_28px_-4px_rgba(200,255,0,0.5)] transition-shadow">
            L
          </div>
          <span className="font-display font-bold text-lg tracking-tight text-white">
            Ledger
          </span>
        </a>

        {/* Nav links */}
        <div className="hidden md:flex items-center gap-1">
          <NavLink href="#how-it-works">How It Works</NavLink>
          <NavLink href="#agents">Agents</NavLink>
          <NavLink href="#features">Features</NavLink>
          <NavLink href="#pricing">Pricing</NavLink>
        </div>

        {/* CTA */}
        <div className="flex items-center gap-3">
          <a href={APP_URL} className="ghost-btn !py-2 !px-4 !text-xs hidden sm:inline-flex">
            Open App
          </a>
          <a href="#pricing" className="lime-btn !py-2 !px-5 !text-xs">
            Get Started
          </a>
        </div>
      </div>
    </nav>
  )
}

function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      className="text-[13px] font-medium text-zinc-500 hover:text-white px-3.5 py-2 rounded-lg
                 hover:bg-white/[0.03] transition-all"
    >
      {children}
    </a>
  )
}
