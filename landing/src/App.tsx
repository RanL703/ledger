import Navbar from './components/Navbar'
import Hero from './components/Hero'
import Ticker from './components/Ticker'
import HowItWorks from './components/HowItWorks'
import Agents from './components/Agents'
import Features from './components/Features'
import Pricing from './components/Pricing'
import CallToAction from './components/CallToAction'
import Footer from './components/Footer'

export default function App() {
  return (
    <div className="min-h-screen bg-void text-zinc-200">
      <Navbar />
      <Hero />
      <Ticker />
      <HowItWorks />
      <Agents />
      <Features />
      <Pricing />
      <CallToAction />
      <Footer />
    </div>
  )
}
