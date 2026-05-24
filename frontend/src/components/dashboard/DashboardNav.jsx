import React from 'react'
import PropTypes from 'prop-types'
import { Link } from 'react-router-dom'
import { ChevronLeft, Hash, Gauge, Wifi, WifiOff, Loader2 } from 'lucide-react'
import { motion } from 'framer-motion'
import { cn } from '@/lib/utils'
import ThemeToggle from '@/components/shared/ThemeToggle'

function TrafficLightLogo() {
  return (
    <svg width="10" height="26" viewBox="0 0 10 26" fill="none" aria-hidden="true">
      <rect x="0" y="0" width="10" height="26" rx="3" className="fill-foreground/10"/>
      <circle cx="5" cy="5" r="2.5" fill="#dc2626"/>
      <circle cx="5" cy="13" r="2.5" fill="#ca8a04"/>
      <circle cx="5" cy="21" r="2.5" fill="#16a34a"/>
    </svg>
  )
}

function StatusBadge({ status }) {
  return (
    <div className={cn(
      'flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border',
      status === 'running'
        ? 'bg-emerald-950/60 text-emerald-400 border-emerald-800/50'
        : status === 'paused'
        ? 'bg-amber-950/60 text-amber-400 border-amber-800/50'
        : 'bg-zinc-800/60 text-zinc-400 border-zinc-700/50'
    )}>
      <motion.div
        className={cn(
          'w-1.5 h-1.5 rounded-full',
          status === 'running' ? 'bg-emerald-400' :
          status === 'paused' ? 'bg-amber-400' : 'bg-zinc-500'
        )}
        animate={status === 'running' ? { opacity: [1, 0.4, 1] } : { opacity: 1 }}
        transition={{ repeat: Infinity, duration: 1.8 }}
      />
      <span className="capitalize">{status}</span>
    </div>
  )
}

StatusBadge.propTypes = { status: PropTypes.string }

function ConnectionBadge({ status }) {
  const isOpen = status === 'open'
  const isConnecting = status === 'connecting'
  return (
    <div className={cn(
      'flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border',
      isOpen ? 'bg-emerald-950/40 text-emerald-400 border-emerald-800/40' :
      isConnecting ? 'bg-amber-950/40 text-amber-400 border-amber-800/40' :
      'bg-red-950/40 text-red-400 border-red-800/40'
    )}>
      {isOpen ? <Wifi size={11}/> : isConnecting ? <Loader2 size={11} className="animate-spin"/> : <WifiOff size={11}/>}
      <span>{isOpen ? 'Connected' : isConnecting ? 'Connecting' : 'Disconnected'}</span>
    </div>
  )
}

ConnectionBadge.propTypes = { status: PropTypes.string }

export default function DashboardNav({ snapshot, demoMode, wsStatus }) {
  const status = snapshot?.status || 'stopped'
  const tick = snapshot?.tick || 0
  const mode = snapshot?.mode || 'normal'

  return (
    <nav className="h-12 bg-card border-b border-border flex items-center justify-between px-4 shrink-0 z-50">
      {/* Left */}
      <div className="flex items-center gap-3">
        <Link
          to="/"
          className="flex items-center gap-1 text-muted-foreground hover:text-foreground transition-colors"
          aria-label="Back to home"
        >
          <ChevronLeft size={16}/>
          <span className="hidden sm:inline text-sm">Back</span>
        </Link>
        <div className="w-px h-5 bg-border"/>
        <div className="flex items-center gap-2">
          <TrafficLightLogo/>
          <span className="font-display font-bold text-sm tracking-tight hidden sm:inline">SmartFlow</span>
        </div>
      </div>

      {/* Center */}
      <div className="hidden md:flex items-center gap-3">
        <StatusBadge status={status}/>
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-mono">
          <Hash size={11}/>
          <span>{tick}</span>
        </div>
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-secondary text-xs text-secondary-foreground border border-border">
          <Gauge size={11}/>
          <span className="capitalize">{mode}</span>
        </div>
      </div>

      {/* Right */}
      <div className="flex items-center gap-2">
        <ConnectionBadge status={demoMode ? 'disconnected' : wsStatus}/>
        <ThemeToggle/>
      </div>
    </nav>
  )
}

DashboardNav.propTypes = {
  snapshot: PropTypes.object,
  demoMode: PropTypes.bool,
  wsStatus: PropTypes.string,
}
