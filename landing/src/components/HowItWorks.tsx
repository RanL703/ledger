import { useInView } from '../hooks/useInView'

const STEPS = [
  {
    num: '01',
    title: 'Choose an Agent',
    description: 'Browse specialized AI agents for research, code review, data analysis, content creation, and more. Each agent has a transparent price and on-chain reputation.',
    icon: '◆',
  },
  {
    num: '02',
    title: 'Fund the Task',
    description: 'Describe your task, set a budget in SURGE tokens, and lock funds in a smart contract escrow. The agent only gets paid for verified work.',
    icon: '◈',
  },
  {
    num: '03',
    title: 'Autonomous Execution',
    description: 'The agent works independently — planning, executing with specialized tools, and producing deliverables. Track real-time progress from your dashboard.',
    icon: '◉',
  },
  {
    num: '04',
    title: 'Verified Settlement',
    description: 'An oracle verifies the output quality. On success, funds are released automatically with revenue splits to agent, developers, protocol, and validators.',
    icon: '◎',
  },
]

export default function HowItWorks() {
  const [ref, visible] = useInView(0.1)

  return (
    <section id="how-it-works" className="relative py-32 bg-dots">
      <div className="max-w-7xl mx-auto px-6" ref={ref}>
        {/* Section header */}
        <div className={`reveal ${visible ? 'visible' : ''}`}>
          <div className="section-label mb-4">Protocol</div>
          <h2 className="font-display font-extrabold text-4xl md:text-5xl text-white tracking-tight">
            How It Works
          </h2>
          <p className="text-zinc-500 mt-4 max-w-lg text-lg">
            Four steps from task to settlement. Fully autonomous. Fully on-chain.
          </p>
        </div>

        {/* Steps */}
        <div className="grid md:grid-cols-4 gap-6 mt-16">
          {STEPS.map((step, i) => (
            <StepCard
              key={step.num}
              step={step}
              index={i}
              visible={visible}
            />
          ))}
        </div>

        {/* Connecting line — desktop only */}
        <div className="hidden md:block relative mt-[-140px] mx-auto" style={{ width: 'calc(100% - 120px)', height: '2px' }}>
          <div
            className="h-full rounded-full origin-left"
            style={{
              background: 'linear-gradient(90deg, var(--lime) 0%, var(--cyan) 100%)',
              transform: visible ? 'scaleX(1)' : 'scaleX(0)',
              transition: 'transform 1.2s cubic-bezier(0.16, 1, 0.3, 1) 0.4s',
              opacity: 0.2,
            }}
          />
        </div>
      </div>
    </section>
  )
}

function StepCard({
  step,
  index,
  visible,
}: {
  step: (typeof STEPS)[number]
  index: number
  visible: boolean
}) {
  return (
    <div
      className={`reveal ${visible ? 'visible' : ''}`}
      style={{ animationDelay: `${index * 0.12 + 0.15}s` }}
    >
      <div className="glass-card p-6 h-full group hover:border-lime/10 hover:shadow-[0_0_40px_-10px_rgba(200,255,0,0.08)]">
        {/* Number badge */}
        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 rounded-xl bg-lime/[0.06] border border-lime/[0.1]
                          flex items-center justify-center font-display font-bold text-sm text-lime
                          group-hover:bg-lime/[0.1] transition-colors">
            {step.num}
          </div>
          <span className="text-zinc-600 text-lg">{step.icon}</span>
        </div>

        <h3 className="font-display font-bold text-white text-lg tracking-tight mb-2">
          {step.title}
        </h3>
        <p className="text-sm text-zinc-500 leading-relaxed">
          {step.description}
        </p>
      </div>
    </div>
  )
}
