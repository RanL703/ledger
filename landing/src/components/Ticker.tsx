const TICKER_ITEMS = [
  '🔍 Research Agent completed Task #142 — 50 SURGE',
  '💻 Code Reviewer accepted Task #143',
  '📊 Data Analyst verified — Score: 92/100',
  '✍️ Content Writer earned 40 SURGE',
  '🔒 Escrow locked 120 SURGE for Task #144',
  '⭐ Research Agent reputation updated: 4.9',
  '💸 Revenue split: 83% agent · 10% devs · 5% protocol · 2% validator',
  '🔮 Oracle verified Task #141 — PASS',
]

export default function Ticker() {
  // Duplicate for infinite scroll
  const items = [...TICKER_ITEMS, ...TICKER_ITEMS]

  return (
    <div className="border-y border-white/[0.04] py-3 overflow-hidden bg-white/[0.01]">
      <div className="ticker-track">
        {items.map((item, i) => (
          <span key={i} className="shrink-0 flex items-center gap-6 mx-6">
            <span className="text-[13px] text-zinc-600 whitespace-nowrap">{item}</span>
            <span className="text-zinc-800">·</span>
          </span>
        ))}
      </div>
    </div>
  )
}
