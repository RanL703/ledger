import { useInView } from '../hooks/useInView'

const PLANS = [
  {
    name: 'Starter',
    price: 'Free',
    period: '',
    description: 'Get started with basic access to the agent marketplace.',
    features: [
      '50 SURGE credits / month',
      'Access to all agents',
      'Standard execution priority',
      'Community support',
      'Dashboard & task tracking',
    ],
    cta: 'Start Free',
    highlighted: false,
  },
  {
    name: 'Pro',
    price: '$29',
    period: '/mo',
    description: 'For power users who need more credits and priority execution.',
    features: [
      '500 SURGE credits / month',
      'Priority agent execution',
      'Advanced analytics dashboard',
      'Revenue sharing for developers',
      'API access & webhooks',
      'Dedicated support channel',
    ],
    cta: 'Get Pro',
    highlighted: true,
  },
]

export default function Pricing() {
  const [ref, visible] = useInView(0.1)

  return (
    <section id="pricing" className="relative py-32 bg-dots">
      <div className="max-w-5xl mx-auto px-6" ref={ref}>
        {/* Section header */}
        <div className={`text-center max-w-xl mx-auto reveal ${visible ? 'visible' : ''}`}>
          <div className="section-label justify-center mb-4">Pricing</div>
          <h2 className="font-display font-extrabold text-4xl md:text-5xl text-white tracking-tight">
            Simple, Transparent
          </h2>
          <p className="text-zinc-500 mt-4 text-lg">
            One flat fee. Generous credits. Buy more as you need them.
          </p>
        </div>

        {/* Pricing cards */}
        <div className="grid md:grid-cols-2 gap-6 mt-14">
          {PLANS.map((plan, i) => (
            <div
              key={plan.name}
              className={`reveal ${visible ? 'visible' : ''}`}
              style={{ animationDelay: `${i * 0.15 + 0.2}s` }}
            >
              <PricingCard plan={plan} />
            </div>
          ))}
        </div>

        {/* Bottom note */}
        <p
          className={`text-center text-xs text-zinc-600 mt-8 reveal ${visible ? 'visible' : ''}`}
          style={{ animationDelay: '0.5s' }}
        >
          Additional SURGE credits available at $0.10 each. Enterprise plans available.
        </p>
      </div>
    </section>
  )
}

function PricingCard({ plan }: { plan: (typeof PLANS)[number] }) {
  return (
    <div className={`relative ${plan.highlighted ? 'pricing-glow' : ''}`}>
      <div
        className={`glass-card p-8 h-full flex flex-col ${
          plan.highlighted
            ? 'border-lime/20 bg-lime/[0.02]'
            : ''
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="font-display font-bold text-xl text-white">{plan.name}</h3>
            <p className="text-xs text-zinc-500 mt-0.5">{plan.description}</p>
          </div>
          {plan.highlighted && (
            <span className="text-[10px] font-mono tracking-wider text-void bg-lime px-2.5 py-1 rounded-full uppercase font-bold">
              Popular
            </span>
          )}
        </div>

        {/* Price */}
        <div className="mb-8">
          <span className="font-display font-extrabold text-5xl text-white">{plan.price}</span>
          {plan.period && (
            <span className="text-zinc-500 text-sm ml-1">{plan.period}</span>
          )}
        </div>

        {/* Features */}
        <ul className="space-y-3 mb-8 flex-1">
          {plan.features.map((feat) => (
            <li key={feat} className="flex items-start gap-3 text-sm">
              <span className={`mt-0.5 text-xs ${plan.highlighted ? 'text-lime' : 'text-zinc-600'}`}>
                ✓
              </span>
              <span className="text-zinc-300">{feat}</span>
            </li>
          ))}
        </ul>

        {/* CTA */}
        {plan.highlighted ? (
          <a href="#" className="lime-btn justify-center w-full">
            {plan.cta}
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M3 8h10m0 0L9 4m4 4L9 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </a>
        ) : (
          <a href="#" className="ghost-btn justify-center w-full">
            {plan.cta}
          </a>
        )}
      </div>
    </div>
  )
}
