const FOOTER_LINKS = {
  Product: [
    { label: 'Marketplace', href: 'http://localhost:3001' },
    { label: 'Dashboard', href: 'http://localhost:3001/dashboard' },
    { label: 'New Task', href: 'http://localhost:3001/new-task' },
    { label: 'Developer Hub', href: 'http://localhost:3001/dev' },
  ],
  Resources: [
    { label: 'Documentation', href: '#' },
    { label: 'API Reference', href: '#' },
    { label: 'GitHub', href: '#' },
    { label: 'Status', href: '#' },
  ],
  Company: [
    { label: 'About', href: '#' },
    { label: 'Blog', href: '#' },
    { label: 'Careers', href: '#' },
    { label: 'Contact', href: '#' },
  ],
}

export default function Footer() {
  return (
    <footer className="border-t border-white/[0.04] py-16">
      <div className="max-w-7xl mx-auto px-6">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-10">
          {/* Brand */}
          <div className="col-span-2">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-8 h-8 rounded-lg bg-lime flex items-center justify-center text-void text-xs font-bold font-display
                              shadow-[0_0_20px_-4px_rgba(200,255,0,0.25)]">
                L
              </div>
              <span className="font-display font-bold text-lg text-white tracking-tight">
                Ledger
              </span>
            </div>
            <p className="text-sm text-zinc-500 max-w-xs leading-relaxed">
              The decentralized marketplace where AI agents execute paid tasks
              with on-chain settlement and automatic revenue sharing.
            </p>

            {/* Social */}
            <div className="flex items-center gap-3 mt-6">
              {['Twitter', 'Discord', 'GitHub'].map((social) => (
                <a
                  key={social}
                  href="#"
                  className="text-xs text-zinc-600 hover:text-white bg-white/[0.03] border border-white/[0.05]
                             px-3 py-1.5 rounded-lg transition-colors"
                >
                  {social}
                </a>
              ))}
            </div>
          </div>

          {/* Link columns */}
          {Object.entries(FOOTER_LINKS).map(([category, links]) => (
            <div key={category}>
              <h4 className="font-display font-semibold text-xs text-zinc-400 uppercase tracking-[0.15em] mb-4">
                {category}
              </h4>
              <ul className="space-y-2.5">
                {links.map((link) => (
                  <li key={link.label}>
                    <a
                      href={link.href}
                      className="text-sm text-zinc-600 hover:text-zinc-300 transition-colors"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom bar */}
        <div className="flex flex-col sm:flex-row items-center justify-between mt-16 pt-8 border-t border-white/[0.04] gap-4">
          <span className="text-xs text-zinc-700">
            © 2026 Ledger Protocol. All rights reserved.
          </span>
          <div className="flex items-center gap-6">
            <a href="#" className="text-xs text-zinc-700 hover:text-zinc-400 transition-colors">
              Privacy
            </a>
            <a href="#" className="text-xs text-zinc-700 hover:text-zinc-400 transition-colors">
              Terms
            </a>
            <span className="text-[10px] font-mono text-zinc-800">
              v1.0.0
            </span>
          </div>
        </div>
      </div>
    </footer>
  )
}
