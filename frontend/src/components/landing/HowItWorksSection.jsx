import { useRef } from 'react'
import { motion, useInView } from 'framer-motion'
import { Eye, Brain, Zap } from 'lucide-react'

const steps = [
  {
    icon: Eye,
    title: 'Sense',
    desc: 'Vehicle sensors detect queue lengths at each approach. Real-time data flows into the optimization engine every second.'
  },
  {
    icon: Brain,
    title: 'Think',
    desc: 'The A* search algorithm evaluates all possible signal phase sequences with 3-tick lookahead, computing the optimal phase using weighted queue + wait-time heuristics.'
  },
  {
    icon: Zap,
    title: 'Act',
    desc: 'The rule-based expert system validates the AI decision against 6 hard safety rules — then switches the signal.'
  }
]

export default function HowItWorksSection() {
  const ref = useRef(null)
  const inView = useInView(ref, { once: true, margin: '-100px' })

  return (
    <section id="how-it-works" className="py-24 sm:py-32 relative" ref={ref}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={inView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6 }} className="text-center mb-16">
          <h2 className="font-display text-3xl sm:text-4xl font-bold mb-4">How It Works</h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">Three-stage pipeline: real-time sensing → AI optimization → rule-validated action</p>
        </motion.div>

        <div className="grid md:grid-cols-3 gap-8 relative">
          {/* Connecting line */}
          <div className="hidden md:block absolute top-16 left-[16.67%] right-[16.67%] h-[2px]">
            <motion.div className="h-full bg-border" initial={{ scaleX: 0 }} animate={inView ? { scaleX: 1 } : {}} transition={{ duration: 1, delay: 0.3 }} style={{ transformOrigin: 'left' }} />
          </div>

          {steps.map((step, i) => (
            <motion.div key={step.title} initial={{ opacity: 0, y: 30 }} animate={inView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.5, delay: 0.2 + i * 0.15 }} className="relative text-center">
              <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl bg-secondary border border-border mb-6 relative z-10">
                <step.icon size={24} className="text-chart-2" />
              </div>
              <h3 className="font-display text-xl font-bold mb-3">{step.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{step.desc}</p>
            </motion.div>
          ))}
        </div>

        {/* Algorithm code box */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={inView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6, delay: 0.8 }} className="mt-16 max-w-2xl mx-auto">
          <div className="rounded-xl border border-border bg-card overflow-hidden">
            <div className="flex items-center gap-2 px-4 py-3 border-b border-border bg-muted/50">
              <div className="flex gap-1.5">
                <span className="w-3 h-3 rounded-full bg-[#dc2626]/60" />
                <span className="w-3 h-3 rounded-full bg-[#ca8a04]/60" />
                <span className="w-3 h-3 rounded-full bg-[#16a34a]/60" />
              </div>
              <span className="text-xs text-muted-foreground font-mono ml-2">algorithm.py</span>
            </div>
            <pre className="p-6 text-sm font-mono text-foreground/80 overflow-x-auto leading-relaxed">
{`f(n) = g(n) + h(n)

g(n) = accumulated vehicle-seconds of delay
h(n) = Σ(queue[d] × (1 + wait[d]/10)) for green lanes
     - Σ(queue[d] × (1 + wait[d]/10) × 1.5) for red lanes`}
            </pre>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
