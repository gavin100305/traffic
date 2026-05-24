import { useRef, useState } from 'react'
import { motion, useInView } from 'framer-motion'
import { ChevronDown } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts'

const chartData = [
  { metric: 'Avg Wait (s)', ai: 12, fixed: 28 },
  { metric: 'Throughput', ai: 142, fixed: 97 },
  { metric: 'Efficiency %', ai: 88, fixed: 60 }
]

const accordionItems = [
  {
    title: 'Greedy Best-First Search',
    content: 'Evaluates all 4 phases instantly using the combined heuristic. O(1) decision time. Best for low-traffic scenarios where quick decisions are sufficient.'
  },
  {
    title: 'A* Search (Default)',
    content: '3-tick lookahead via priority queue. f(n) = g(n) + h(n). Finds globally optimal phase sequence by evaluating future consequences. Best overall performance.'
  },
  {
    title: 'Rule Engine (6 Safety Rules)',
    content: '6 priority-ordered safety rules evaluated BEFORE AI. Emergency Override → Min Green Time → Pedestrian → Critical Queue → Starvation Prevention → Night Mode Extension.'
  }
]

function AccordionItem({ title, content, isOpen, onToggle }) {
  return (
    <div className="border border-border rounded-lg overflow-hidden">
      <button onClick={onToggle} className="w-full flex items-center justify-between px-5 py-4 text-left hover:bg-muted/50 transition-colors">
        <span className="font-display font-bold text-sm">{title}</span>
        <motion.div animate={{ rotate: isOpen ? 180 : 0 }} transition={{ duration: 0.2 }}>
          <ChevronDown size={16} className="text-muted-foreground" />
        </motion.div>
      </button>
      <motion.div initial={false} animate={{ height: isOpen ? 'auto' : 0, opacity: isOpen ? 1 : 0 }} transition={{ duration: 0.3 }} className="overflow-hidden">
        <div className="px-5 pb-4 text-sm text-muted-foreground leading-relaxed">{content}</div>
      </motion.div>
    </div>
  )
}

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload) return null
  return (
    <div className="bg-card border border-border rounded-lg p-3 shadow-lg">
      <p className="text-xs font-mono text-muted-foreground mb-2">{label}</p>
      {payload.map((p) => (
        <p key={p.name} className="text-xs font-mono" style={{ color: p.color }}>
          {p.name}: {p.value}
        </p>
      ))}
    </div>
  )
}

export default function AlgorithmSection() {
  const ref = useRef(null)
  const inView = useInView(ref, { once: true, margin: '-80px' })
  const [openIndex, setOpenIndex] = useState(1)

  return (
    <section id="algorithm" className="py-24 sm:py-32" ref={ref}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={inView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6 }} className="text-center mb-16">
          <h2 className="font-display text-3xl sm:text-4xl font-bold mb-4">Algorithm Deep Dive</h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">Compare AI search strategies and understand the safety rule engine</p>
        </motion.div>
        <div className="grid lg:grid-cols-2 gap-12 items-start">
          <motion.div initial={{ opacity: 0, x: -20 }} animate={inView ? { opacity: 1, x: 0 } : {}} transition={{ duration: 0.6, delay: 0.2 }} className="space-y-3">
            {accordionItems.map((item, i) => (
              <AccordionItem key={i} title={item.title} content={item.content} isOpen={openIndex === i} onToggle={() => setOpenIndex(openIndex === i ? -1 : i)} />
            ))}
          </motion.div>
          <motion.div initial={{ opacity: 0, x: 20 }} animate={inView ? { opacity: 1, x: 0 } : {}} transition={{ duration: 0.6, delay: 0.4 }} className="bg-card border border-border rounded-xl p-6">
            <h3 className="font-display text-sm font-bold mb-6">AI vs Fixed Timer</h3>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={chartData} barGap={8}>
                <XAxis dataKey="metric" tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} axisLine={false} tickLine={false} width={40} />
                <Tooltip content={<CustomTooltip />} cursor={false} />
                <Bar dataKey="ai" name="AI" radius={[4, 4, 0, 0]} maxBarSize={40}>
                  {chartData.map((_, i) => <Cell key={i} fill="var(--chart-2)" />)}
                </Bar>
                <Bar dataKey="fixed" name="Fixed" radius={[4, 4, 0, 0]} maxBarSize={40}>
                  {chartData.map((_, i) => <Cell key={i} fill="var(--muted-foreground)" />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
