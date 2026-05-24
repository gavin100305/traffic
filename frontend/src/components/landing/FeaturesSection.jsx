import { useRef } from 'react'
import { motion, useInView } from 'framer-motion'
import { Activity, Shield, GitBranch, BarChart2, Radio, Car } from 'lucide-react'

const features = [
  { icon: Activity, title: 'Real-Time Optimization', desc: 'Signal phases update every second based on live traffic analysis' },
  { icon: Shield, title: 'Rule-Based Safety', desc: '6 hard rules: emergency, pedestrian, starvation, critical queue' },
  { icon: GitBranch, title: '3 AI Algorithms', desc: 'Switch between Greedy, A*, BFS mid-simulation' },
  { icon: BarChart2, title: 'Live Analytics', desc: 'AI vs fixed-timer comparison with real metrics' },
  { icon: Radio, title: 'WebSocket Streaming', desc: 'Live dashboard via WebSocket — 1-second tick updates' },
  { icon: Car, title: 'Traffic Modes', desc: 'Normal (35%), Rush Hour (65%), Night (15%) arrival rates' }
]

export default function FeaturesSection() {
  const ref = useRef(null)
  const inView = useInView(ref, { once: true, margin: '-80px' })

  return (
    <section id="features" className="py-24 sm:py-32 bg-muted/30" ref={ref}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={inView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6 }} className="text-center mb-16">
          <h2 className="font-display text-3xl sm:text-4xl font-bold mb-4">Features</h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">A complete traffic optimization platform built for real-time performance</p>
        </motion.div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((f, i) => (
            <motion.div key={f.title} initial={{ opacity: 0, y: 30 }} animate={inView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.5, delay: i * 0.1 }} className="group p-6 rounded-xl border border-border bg-card hover:border-chart-2/30 hover:-translate-y-1 transition-all duration-300">
              <div className="inline-flex items-center justify-center w-11 h-11 rounded-lg bg-secondary mb-4 group-hover:bg-chart-2/10 transition-colors">
                <f.icon size={20} className="text-chart-2" />
              </div>
              <h3 className="font-display text-base font-bold mb-2">{f.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}
