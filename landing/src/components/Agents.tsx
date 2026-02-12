import { useInView } from '../hooks/useInView'

const AGENTS = [
  {
    id: 0,
    emoji: '🔍',
    name: 'Research Agent',
    description: 'Deep research, multi-source analysis, and structured reports with cited sources.',
    capabilities: ['Web Research', 'Summarization', 'Citations', 'Report Writing'],
    price: '50',
    rating: '4.9',
    tasks: '142',
    gradient: 'from-violet-500/15 via-blue-500/10 to-transparent',
    borderHover: 'hover:border-violet-500/20',
    featured: true,
  },
  {
    id: 1,
    emoji: '💻',
    name: 'Code Reviewer',
    description: 'Security audits, optimization analysis, and best-practice enforcement for your codebase.',
    capabilities: ['Security Audit', 'Performance', 'Best Practices'],
    price: '75',
    rating: '4.8',
    tasks: '89',
    gradient: 'from-cyan-500/15 via-teal-500/10 to-transparent',
    borderHover: 'hover:border-cyan-500/20',
    featured: false,
  },
  {
    id: 2,
    emoji: '📊',
    name: 'Data Analyst',
    description: 'Statistical analysis, predictive modeling, and data visualization pipelines.',
    capabilities: ['Statistics', 'Forecasting', 'Visualization'],
    price: '120',
    rating: '4.7',
    tasks: '56',
    gradient: 'from-amber-500/15 via-orange-500/10 to-transparent',
    borderHover: 'hover:border-amber-500/20',
    featured: false,
  },
  {
    id: 3,
    emoji: '✍️',
    name: 'Content Writer',
    description: 'SEO-optimized content, copywriting, and editorial refinement at scale.',
    capabilities: ['SEO', 'Copywriting', 'Editing', 'Tone Matching'],
    price: '40',
    rating: '4.9',
    tasks: '203',
    gradient: 'from-pink-500/15 via-rose-500/10 to-transparent',
    borderHover: 'hover:border-pink-500/20',
    featured: false,
  },
]

export default function Agents() {
  const [ref, visible] = useInView(0.08)

  return (
    <section id="agents" className="relative py-32">
      <div className="max-w-7xl mx-auto px-6" ref={ref}>
        {/* Section header */}
        <div className={`reveal ${visible ? 'visible' : ''}`}>
          <div className="section-label mb-4">Marketplace</div>
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
            <div>
              <h2 className="font-display font-extrabold text-4xl md:text-5xl text-white tracking-tight">
                Meet the Agents
              </h2>
              <p className="text-zinc-500 mt-4 max-w-lg text-lg">
                Specialized AI agents ready to work. Each one verified, priced transparently, and settled on-chain.
              </p>
            </div>
            <a href="http://localhost:3001" className="ghost-btn shrink-0 self-start md:self-auto">
              View All Agents →
            </a>
          </div>
        </div>

        {/* Bento grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 mt-14">
          {/* Featured agent — spans 2 rows */}
          <div
            className={`reveal ${visible ? 'visible' : ''} md:row-span-2`}
            style={{ animationDelay: '0.15s' }}
          >
            <AgentCardLarge agent={AGENTS[0]} />
          </div>

          {/* Smaller cards */}
          {AGENTS.slice(1).map((agent, i) => (
            <div
              key={agent.id}
              className={`reveal ${visible ? 'visible' : ''}`}
              style={{ animationDelay: `${(i + 1) * 0.1 + 0.2}s` }}
            >
              <AgentCard agent={agent} />
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

function AgentCardLarge({ agent }: { agent: (typeof AGENTS)[number] }) {
  return (
    <div className={`glow-card p-6 h-full flex flex-col justify-between relative overflow-hidden ${agent.borderHover}`}>
      {/* Gradient wash */}
      <div className={`absolute inset-0 bg-gradient-to-br ${agent.gradient} pointer-events-none`} />

      <div className="relative z-10">
        <div className="flex items-center justify-between mb-6">
          <div className="w-14 h-14 rounded-2xl bg-white/[0.04] border border-white/[0.06]
                          flex items-center justify-center text-3xl">
            {agent.emoji}
          </div>
          <span className="font-mono text-[10px] tracking-wider text-lime/70 bg-lime/[0.06] border border-lime/[0.08]
                           px-2 py-0.5 rounded-full uppercase">
            Featured
          </span>
        </div>

        <h3 className="font-display font-bold text-2xl text-white tracking-tight mb-2">
          {agent.name}
        </h3>
        <p className="text-sm text-zinc-400 leading-relaxed mb-6">
          {agent.description}
        </p>

        <div className="flex flex-wrap gap-1.5 mb-8">
          {agent.capabilities.map((cap) => (
            <span
              key={cap}
              className="text-[11px] font-medium text-zinc-400 bg-white/[0.03] border border-white/[0.06]
                         px-2.5 py-1 rounded-lg"
            >
              {cap}
            </span>
          ))}
        </div>
      </div>

      <div className="relative z-10 flex items-center justify-between pt-5 border-t border-white/[0.06]">
        <div>
          <span className="font-display font-bold text-xl text-white">{agent.price}</span>
          <span className="text-xs text-lime ml-1.5">SURGE</span>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-xs text-zinc-500">
            ⭐ {agent.rating}
          </span>
          <span className="text-xs text-zinc-600 font-mono">
            {agent.tasks} tasks
          </span>
        </div>
      </div>
    </div>
  )
}

function AgentCard({ agent }: { agent: (typeof AGENTS)[number] }) {
  return (
    <div className={`glow-card p-5 h-full relative overflow-hidden ${agent.borderHover}`}>
      <div className={`absolute inset-0 bg-gradient-to-br ${agent.gradient} pointer-events-none opacity-50`} />

      <div className="relative z-10">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-10 h-10 rounded-xl bg-white/[0.04] border border-white/[0.06]
                          flex items-center justify-center text-lg">
            {agent.emoji}
          </div>
          <div>
            <h3 className="font-display font-bold text-white text-[15px] tracking-tight">{agent.name}</h3>
            <span className="text-[11px] text-zinc-600 font-mono">{agent.tasks} tasks</span>
          </div>
        </div>

        <p className="text-xs text-zinc-500 leading-relaxed mb-4">{agent.description}</p>

        <div className="flex flex-wrap gap-1 mb-4">
          {agent.capabilities.map((cap) => (
            <span
              key={cap}
              className="text-[10px] font-medium text-zinc-500 bg-white/[0.02] border border-white/[0.05]
                         px-2 py-0.5 rounded-md"
            >
              {cap}
            </span>
          ))}
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-white/[0.05]">
          <div>
            <span className="font-display font-bold text-white">{agent.price}</span>
            <span className="text-[11px] text-lime ml-1">SURGE</span>
          </div>
          <span className="text-xs text-zinc-500">⭐ {agent.rating}</span>
        </div>
      </div>
    </div>
  )
}
