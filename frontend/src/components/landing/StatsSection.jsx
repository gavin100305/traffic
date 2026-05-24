import { useRef, useState } from 'react'
import { motion, useInView } from 'framer-motion'
import AnimatedCounter from '@/components/shared/AnimatedCounter'

const stats = [
  { value: 45, suffix: '%', label: 'Reduction in average wait time' },
  { value: 3, suffix: '', label: 'AI algorithms selectable' },
  { value: 6, suffix: '', label: 'Rule-based overrides' },
  { value: 1, suffix: 's', label: 'Signal update interval' }
]

export default function StatsSection() {
  const ref = useRef(null)
  const inView = useInView(ref, { once: true, margin: '-100px' })

  return (
    <section id="demo" className="py-24 sm:py-32 bg-foreground text-background" ref={ref}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {stats.map((s, i) => (
            <motion.div key={s.label} initial={{ opacity: 0, y: 20 }} animate={inView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.5, delay: i * 0.1 }} className="text-center">
              <div className="text-5xl sm:text-6xl mb-3">
                <AnimatedCounter value={s.value} suffix={s.suffix} trigger={inView} duration={1800} className="text-background" />
              </div>
              <p className="text-sm opacity-60">{s.label}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}
