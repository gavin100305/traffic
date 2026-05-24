import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight } from 'lucide-react'

export default function CtaSection() {
  return (
    <section className="py-24 sm:py-32 bg-muted/30">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6 }}>
          <h2 className="font-display text-3xl sm:text-4xl font-bold mb-4">See It in Action</h2>
          <p className="text-muted-foreground mb-8 max-w-lg mx-auto">Experience AI-powered traffic optimization in real time. Watch the algorithms compete against fixed timers.</p>
          <Link to="/dashboard" className="inline-flex items-center gap-2 px-8 py-4 rounded-lg bg-primary text-primary-foreground font-medium hover:opacity-90 transition-opacity text-base group">
            Open Dashboard
            <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
          </Link>
          <p className="text-xs text-muted-foreground mt-4">No setup required. Click Start to begin simulation.</p>
        </motion.div>
      </div>
    </section>
  )
}
