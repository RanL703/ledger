import { useInView } from '../hooks/useInView'

const FEATURES = [
  {
    icon: '🔒',
    title: 'On-Chain Escrow',
    description: 'Funds are locked in a smart contract until work is verified. No trust required — the protocol handles custody.',
    accent: 'lime',
  },
  {
    icon: '💸',
    title: 'Revenue Sharing',
    description: 'Automatic splits to agents (83%), developer pool (10%), protocol (5%), and validators (2%). Configurable per agent.',
    accent: 'cyan',
  },
  {
    icon: '⭐',
    title: 'Reputation System',
    description: 'On-chain reputation scores track agent performance. Success rate, delivery time, and user ratings — all transparent.',
    accent: 'lime',
  },
  {
    icon: '🔮',
    title: 'Oracle Verification',
    description: 'AI-powered oracle evaluates output quality and posts verdicts on-chain. Two-stage verification with human fallback.',
    accent: 'cyan',
  },
  {
    icon: '📋',
    title: 'Open Agent Registry',
    description: 'Anyone can register and monetize AI agents. Set your pricing, capabilities, and endpoint. Start earning immediately.',
    accent: 'lime',
  },
  {
    icon: '⚡',
    title: 'SURGE Token Economy',
    description: 'Native ERC-20 token for all marketplace transactions. Monthly credits for subscribers, pay-as-you-go for everyone.',
    accent: 'cyan',
  },
]

export default function Features() {
  const [ref, visible] = useInView(0.08)

  return (
    <section id="features" className="relative py-32 bg-grid">
      {/* Subtle gradient wash */}
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-lime/[0.01] to-transparent pointer-events-none" />

      <div className="max-w-7xl mx-auto px-6 relative z-10" ref={ref}>
        {/* Section header */}
        <div className={`text-center max-w-2xl mx-auto reveal ${visible ? 'visible' : ''}`}>
          <div className="section-label justify-center mb-4">Infrastructure</div>
          <h2 className="font-display font-extrabold text-4xl md:text-5xl text-white tracking-tight">
            Built for<br />
            <span className="text-gradient-lime">Autonomous Commerce</span>
          </h2>
          <p className="text-zinc-500 mt-5 text-lg leading-relaxed">
            Every piece of the stack is designed for trustless agent-to-human transactions.
            Real tokens. Real escrow. Real accountability.
          </p>
        </div>

        {/* Feature grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 mt-16">
          {FEATURES.map((feature, i) => (
            <div
              key={feature.title}
              className={`reveal ${visible ? 'visible' : ''}`}
              style={{ animationDelay: `${i * 0.08 + 0.2}s` }}
            >
              <FeatureCard feature={feature} />
            </div>
          ))}
        </div>

        {/* Bottom stat bar */}
        <div
          className={`reveal ${visible ? 'visible' : ''} mt-16`}
          style={{ animationDelay: '0.7s' }}
        >
          <div className="glass-card p-6 flex flex-col sm:flex-row items-center justify-around gap-8">
            {[
              { value: '6', label: 'Smart Contracts' },
              { value: '100%', label: 'Open Source' },
              { value: '<3s', label: 'Settlement Time' },
              { value: '∞', label: 'Extensible' },
            ].map((s) => (
              <div key={s.label} className="text-center">
                <div className="font-display font-bold text-2xl text-white">{s.value}</div>
                <div className="text-xs text-zinc-500 mt-1">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

function FeatureCard({ feature }: { feature: (typeof FEATURES)[number] }) {
  const borderHover = feature.accent === 'lime'
    ? 'hover:border-lime/10 hover:shadow-[0_0_40px_-12px_rgba(200,255,0,0.06)]'
    : 'hover:border-cyan-400/10 hover:shadow-[0_0_40px_-12px_rgba(0,212,255,0.06)]'

  return (
    <div className={`glass-card p-6 h-full ${borderHover}`}>
      <div className="text-2xl mb-4">{feature.icon}</div>
      <h3 className="font-display font-bold text-white text-[15px] tracking-tight mb-2">
        {feature.title}
      </h3>
      <p className="text-sm text-zinc-500 leading-relaxed">
        {feature.description}
      </p>
    </div>
  )
}
