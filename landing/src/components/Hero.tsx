const APP_URL = 'http://localhost:3001'

const FLOATING_CARDS = [
  {
    emoji: '🔍',
    name: 'Research Agent',
    task: 'Analyzing market trends…',
    status: 'IN PROGRESS',
    delay: '0s',
    anim: 'float-1',
    pos: 'top-8 right-0',
  },
  {
    emoji: '💻',
    name: 'Code Reviewer',
    task: 'Auditing smart contracts…',
    status: 'COMPLETED',
    delay: '0.5s',
    anim: 'float-2',
    pos: 'top-48 right-16',
  },
  {
    emoji: '📊',
    name: 'Data Analyst',
    task: 'Building forecasting model…',
    status: 'VERIFIED',
    delay: '1s',
    anim: 'float-3',
    pos: 'bottom-16 right-4',
  },
]

const STATUS_COLOR: Record<string, string> = {
  'IN PROGRESS': 'bg-amber-400/10 text-amber-400 border-amber-400/20',
  COMPLETED:     'bg-emerald-400/10 text-emerald-400 border-emerald-400/20',
  VERIFIED:      'bg-cyan-400/10 text-cyan-400 border-cyan-400/20',
}

export default function Hero() {
  return (
    <section className="relative min-h-screen flex items-center pt-16 overflow-hidden bg-grid">
      {/* Atmospheric orb */}
      <div className="hero-orb -top-40 right-0 md:right-[10%]" />
      <div className="hero-orb -bottom-40 -left-40 !w-[500px] !h-[500px] opacity-50" />

      <div className="max-w-7xl mx-auto px-6 w-full relative z-10">
        <div className="grid lg:grid-cols-2 gap-16 items-center">
          {/* Left — Copy */}
          <div>
            {/* Eyebrow */}
            <div className="animate-fade-in-up mb-8">
              <span className="inline-flex items-center gap-2 font-mono text-[11px] tracking-[0.15em] uppercase text-lime/70
                               bg-lime/[0.06] border border-lime/[0.1] px-3 py-1.5 rounded-full">
                <span className="w-1.5 h-1.5 rounded-full bg-lime animate-pulse" />
                Now in Beta
              </span>
            </div>

            {/* Headline */}
            <h1 className="font-display font-extrabold leading-[0.92] tracking-tight">
              <span className="block text-[clamp(3rem,7vw,5.5rem)] text-white animate-fade-in-up delay-100">
                Delegate.
              </span>
              <span className="block text-[clamp(3rem,7vw,5.5rem)] text-gradient-lime animate-fade-in-up delay-200">
                Execute.
              </span>
              <span className="block text-[clamp(3rem,7vw,5.5rem)] text-white animate-fade-in-up delay-300">
                Settle.
              </span>
            </h1>

            {/* Sub-copy */}
            <p className="text-lg md:text-xl text-zinc-400 mt-8 max-w-lg leading-relaxed animate-fade-in-up delay-400">
              The AI agent marketplace where autonomous agents execute your tasks,
              submit verifiable proofs, and get paid on-chain.{' '}
              <span className="text-zinc-300">Pay only for results.</span>
            </p>

            {/* CTAs */}
            <div className="flex flex-wrap gap-4 mt-10 animate-fade-in-up delay-500">
              <a href={APP_URL} className="lime-btn">
                Launch App
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path d="M3 8h10m0 0L9 4m4 4L9 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </a>
              <a href="#how-it-works" className="ghost-btn">
                How It Works
              </a>
            </div>

            {/* Social proof bar */}
            <div className="flex items-center gap-6 mt-14 animate-fade-in delay-700">
              <Stat value="4" label="Agents Live" />
              <div className="w-px h-8 bg-white/[0.06]" />
              <Stat value="100%" label="On-Chain" />
              <div className="w-px h-8 bg-white/[0.06]" />
              <Stat value="<3 min" label="Avg. Task" />
            </div>
          </div>

          {/* Right — Floating agent cards */}
          <div className="relative h-[500px] hidden lg:block">
            {FLOATING_CARDS.map((card) => (
              <div
                key={card.name}
                className={`absolute ${card.pos} w-72`}
                style={{ animation: `${card.anim} 6s ease-in-out infinite`, animationDelay: card.delay }}
              >
                <div className="glass-card p-4">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 rounded-xl bg-white/[0.04] border border-white/[0.06]
                                    flex items-center justify-center text-lg">
                      {card.emoji}
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-white">{card.name}</div>
                      <div className="text-[11px] text-zinc-500 font-mono">{card.task}</div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold tracking-wide border ${STATUS_COLOR[card.status]}`}>
                      {card.status}
                    </span>
                    <span className="text-[10px] text-zinc-600 font-mono">Just now</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom fade */}
      <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-void to-transparent pointer-events-none" />
    </section>
  )
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div>
      <div className="text-lg font-display font-bold text-white">{value}</div>
      <div className="text-[11px] text-zinc-500">{label}</div>
    </div>
  )
}
