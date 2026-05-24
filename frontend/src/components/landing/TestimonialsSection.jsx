import { useRef } from 'react'
import { motion, useInView } from 'framer-motion'

const testimonials = [
  {
    name: 'Prof. Sharma',
    initials: 'PS',
    quote: 'The combination of A* search with a rule-based override system shows a sophisticated understanding of AI search. The real-time dashboard is impressive.'
  },
  {
    name: 'Prof. Mehta',
    initials: 'PM',
    quote: 'The starvation prevention rule and emergency override demonstrate thoughtful system design. The AI vs fixed-timer comparison is particularly compelling.'
  },
  {
    name: 'Prof. Kulkarni',
    initials: 'PK',
    quote: 'Excellent use of WebSockets for real-time updates. Switching between Greedy, A*, and BFS mid-simulation is a great teaching tool.'
  }
]

export default function TestimonialsSection() {
  const ref = useRef(null)
  const inView = useInView(ref, { once: true, margin: '-80px' })

  return (
    <section className="py-24 sm:py-32" ref={ref}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={inView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6 }} className="text-center mb-16">
          <h2 className="font-display text-3xl sm:text-4xl font-bold mb-4">Evaluation Feedback</h2>
          <p className="text-muted-foreground">What the reviewers said</p>
        </motion.div>
        <div className="grid md:grid-cols-3 gap-6">
          {testimonials.map((t, i) => (
            <motion.div key={t.name} initial={{ opacity: 0, y: 30 }} animate={inView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.5, delay: i * 0.12 }} className="p-6 rounded-xl border border-border bg-card hover:-translate-y-1 transition-transform duration-300">
              <p className="text-sm text-muted-foreground leading-relaxed mb-6 italic">"{t.quote}"</p>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center text-sm font-display font-bold text-secondary-foreground">{t.initials}</div>
                <span className="text-sm font-medium">{t.name}</span>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}
