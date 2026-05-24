import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Menu, X } from 'lucide-react'
import ThemeToggle from '@/components/shared/ThemeToggle'
import { cn } from '@/lib/utils'

const navLinks = [
  { label: 'How It Works', href: '#how-it-works' },
  { label: 'Features', href: '#features' },
  { label: 'Algorithm', href: '#algorithm' },
  { label: 'Demo', href: '#demo' }
]

function TrafficLightLogo() {
  return (
    <svg width="16" height="40" viewBox="0 0 16 40" fill="none">
      <rect x="2" y="0" width="12" height="40" rx="3" className="fill-foreground/10" />
      <circle cx="8" cy="8" r="4" fill="#dc2626" />
      <circle cx="8" cy="20" r="4" fill="#ca8a04" />
      <circle cx="8" cy="32" r="4" fill="#16a34a" />
    </svg>
  )
}

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 50)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [mobileOpen])

  return (
    <>
      <nav id="navbar" className={cn(
        'fixed top-0 left-0 right-0 z-50 transition-all duration-300',
        'backdrop-blur-md bg-background/80',
        scrolled && 'border-b border-border shadow-sm'
      )}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <a href="#" className="flex items-center gap-2.5">
              <TrafficLightLogo />
              <span className="font-display font-bold text-lg tracking-tight">SmartFlow</span>
            </a>
            <div className="hidden md:flex items-center gap-8">
              {navLinks.map((l) => (
                <a key={l.href} href={l.href} className="text-sm text-muted-foreground hover:text-foreground transition-colors font-body font-medium">{l.label}</a>
              ))}
            </div>
            <div className="flex items-center gap-3">
              <ThemeToggle />
              <Link to="/dashboard" className="hidden sm:inline-flex items-center px-4 py-2 text-sm font-medium rounded-lg bg-primary text-primary-foreground hover:opacity-90 transition-opacity">Open Dashboard</Link>
              <button id="mobile-menu-toggle" onClick={() => setMobileOpen(!mobileOpen)} className="md:hidden p-2 rounded-lg hover:bg-secondary transition-colors" aria-label="Toggle menu">
                {mobileOpen ? <X size={20} /> : <Menu size={20} />}
              </button>
            </div>
          </div>
        </div>
      </nav>
      <AnimatePresence>
        {mobileOpen && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-40 bg-background/98 backdrop-blur-xl md:hidden">
            <motion.div initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.1 }} className="flex flex-col items-center justify-center h-full gap-8">
              {navLinks.map((l, i) => (
                <motion.a key={l.href} href={l.href} onClick={() => setMobileOpen(false)} initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.15 + i * 0.05 }} className="text-2xl font-display font-bold hover:text-chart-2 transition-colors">{l.label}</motion.a>
              ))}
              <Link to="/dashboard" onClick={() => setMobileOpen(false)} className="px-6 py-3 text-base font-medium rounded-lg bg-primary text-primary-foreground">Open Dashboard</Link>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
