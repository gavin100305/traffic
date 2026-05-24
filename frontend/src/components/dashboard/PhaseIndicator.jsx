import React from 'react'
import PropTypes from 'prop-types'
import { motion } from 'framer-motion'
import { Timer, Clock } from 'lucide-react'
import { overridePhase } from '@/lib/api'
import { cn } from '@/lib/utils'

const GREEN_DIRS_BY_PHASE = { 0: ['N', 'S'], 1: ['E', 'W'], 2: ['N', 'S'], 3: [] }
const PHASE_MAX = { 0: 45, 1: 45, 2: 20, 3: 25 }
const NAMES = { N: 'North', S: 'South', E: 'East', W: 'West' }

export default function PhaseIndicator({ snapshot, demoMode }) {
  const currentPhase = snapshot?.current_phase ?? 0
  const phaseName = snapshot?.current_phase_name || 'Waiting...'
  const duration = snapshot?.phase_duration_seconds || 0
  const maxDuration = PHASE_MAX[currentPhase] || 45
  const status = snapshot?.status || 'stopped'

  const greenDirs = GREEN_DIRS_BY_PHASE[currentPhase] || []
  const redDirs = ['N', 'S', 'E', 'W'].filter(d => !greenDirs.includes(d))

  const tick = snapshot?.tick || 0
  const fixedPhase = Math.floor(tick / 15) % 2
  const fixedPhaseName = fixedPhase === 0 ? 'North-South Through' : 'East-West Through'
  const timerMatchesAI = fixedPhase === currentPhase

  const handleOverride = async (phaseId) => {
    if (demoMode) return
    await overridePhase(phaseId, 'Manual override from dashboard')
  }

  return (
    <div className="rounded-xl border border-border bg-card p-4">
      {/* Phase dots + status */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex gap-1.5">
          {[0, 1, 2, 3].map(i => (
            <button
              key={i}
              onClick={() => handleOverride(i)}
              aria-label={`Switch to phase ${i}`}
              disabled={demoMode}
              className={cn(
                'w-2.5 h-2.5 rounded-full transition-all duration-200 disabled:cursor-not-allowed',
                currentPhase === i ? 'bg-emerald-400 scale-110' : 'bg-border hover:bg-border/70'
              )}
            />
          ))}
        </div>
        <span className={cn(
          'text-xs font-semibold uppercase tracking-wider',
          status === 'running' ? 'text-emerald-400' : 'text-muted-foreground'
        )}>
          {status}
        </span>
      </div>

      {/* Phase name */}
      <h2 className="font-display text-2xl font-bold mb-3 leading-tight">
        {phaseName}
      </h2>

      {/* Duration bar */}
      <div className="mb-4">
        <div className="flex justify-between text-xs text-muted-foreground mb-1.5">
          <div className="flex items-center gap-1">
            <Timer size={11}/>
            <span>Active: {duration}s</span>
          </div>
          <span>{duration}/{maxDuration}s</span>
        </div>
        <div className="w-full h-1 bg-border rounded-full">
          <motion.div
            className="h-1 rounded-full bg-emerald-500"
            animate={{ width: `${Math.min((duration / maxDuration) * 100, 100)}%` }}
            transition={{ duration: 0.5 }}
          />
        </div>
      </div>

      {/* Green / Red direction pills */}
      <div className="space-y-2">
        <div className="flex items-center gap-2 flex-wrap">
          <div className="w-2 h-2 rounded-full bg-emerald-400 shrink-0"/>
          <span className="text-xs text-muted-foreground">Green:</span>
          <div className="flex gap-1 flex-wrap">
            {greenDirs.length > 0 ? greenDirs.map(d => (
              <span key={d} className="text-xs px-1.5 py-0.5 rounded bg-emerald-950/50 text-emerald-400 font-mono">
                {NAMES[d]}
              </span>
            )) : <span className="text-xs text-muted-foreground font-mono">None</span>}
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <div className="w-2 h-2 rounded-full bg-red-400 shrink-0"/>
          <span className="text-xs text-muted-foreground">Red:</span>
          <div className="flex gap-1 flex-wrap">
            {redDirs.map(d => (
              <span key={d} className="text-xs px-1.5 py-0.5 rounded bg-red-950/50 text-red-400 font-mono">
                {NAMES[d]}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Fixed timer comparison */}
      <div className="mt-3 pt-3 border-t border-border flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Clock size={11}/>
          <span>Fixed: {fixedPhaseName}</span>
        </div>
        <span className={cn(
          'text-xs px-1.5 py-0.5 rounded font-medium',
          timerMatchesAI ? 'bg-emerald-950/50 text-emerald-400' : 'bg-amber-950/50 text-amber-400'
        )}>
          {timerMatchesAI ? 'SAME' : 'DIFF'}
        </span>
      </div>
    </div>
  )
}

PhaseIndicator.propTypes = {
  snapshot: PropTypes.object,
  demoMode: PropTypes.bool,
}
