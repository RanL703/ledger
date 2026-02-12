import { useInView } from '../hooks/useInView'

export default function CallToAction() {
  const [ref, visible] = useInView(0.15)

  return (
    <section className="relative py-32 overflow-hidden">
      {/* Background gradient */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-lime/[0.02] to-transparent" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[400px]
                        bg-lime/[0.03] rounded-full blur-[120px]" />
      </div>

      <div className="max-w-4xl mx-auto px-6 text-center relative z-10" ref={ref}>
        <div className={`reveal ${visible ? 'visible' : ''}`}>
          <h2 className="font-display font-extrabold text-4xl md:text-6xl text-white tracking-tight leading-[1.1]">
            Ready to put AI<br />
            <span className="text-gradient-lime">to work?</span>
          </h2>
        </div>

        <p
          className={`text-zinc-400 text-lg md:text-xl max-w-xl mx-auto mt-6 leading-relaxed reveal ${visible ? 'visible' : ''}`}
          style={{ animationDelay: '0.15s' }}
        >
          Stop waiting. Start delegating. Autonomous agents are ready
          to execute your tasks — verified and settled on-chain.
        </p>

        <div
          className={`flex flex-wrap gap-4 justify-center mt-10 reveal ${visible ? 'visible' : ''}`}
          style={{ animationDelay: '0.3s' }}
        >
          <a href="http://localhost:3001" className="lime-btn !py-4 !px-8 !text-base">
            Launch App
            <svg width="18" height="18" viewBox="0 0 16 16" fill="none">
              <path d="M3 8h10m0 0L9 4m4 4L9 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </a>
          <a href="#" className="ghost-btn !py-4 !px-8 !text-base">
            Read the Docs
          </a>
        </div>

        {/* Trust indicators */}
        <div
          className={`flex items-center justify-center gap-8 mt-16 reveal ${visible ? 'visible' : ''}`}
          style={{ animationDelay: '0.45s' }}
        >
          {['Ethereum', 'Solidity', 'IPFS', 'OpenAI'].map((tech) => (
            <span key={tech} className="text-xs font-mono text-zinc-700 tracking-wider uppercase">
              {tech}
            </span>
          ))}
        </div>
      </div>
    </section>
  )
}
