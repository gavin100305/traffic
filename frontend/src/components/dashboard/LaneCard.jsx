import React from 'react'
import PropTypes from 'prop-types'
import { motion } from 'framer-motion'
import { ArrowUp, ArrowDown, ArrowRight, ArrowLeft, Timer, TrendingUp, TrendingDown, Siren } from 'lucide-react'
import { cn } from '@/lib/utils'

const DIR_ICONS = { N: ArrowUp, S: ArrowDown, E: ArrowRight, W: ArrowLeft }
const DIR_NAMES = { N: 'North', S: 'South', E: 'East', W: 'West' }

/* Traffic-light signal dot */
function SignalDot({ isGreen, isEmg }) {
  const color = isEmg ? 'bg-red-500 shadow-red-500/60' : isGreen ? 'bg-emerald-400 shadow-emerald-400/60' : 'bg-red-500 shadow-red-500/60'
  return (
    <motion.div
      className={cn('w-3 h-3 rounded-full shadow-[0_0_8px_2px]', color)}
      animate={{ opacity: isGreen || isEmg ? [1, 0.5, 1] : 1 }}
      transition={{ repeat: Infinity, duration: 1.4 }}
    />
  )
}
SignalDot.propTypes = { isGreen: PropTypes.bool, isEmg: PropTypes.bool }

export default function LaneCard({ direction, laneState }) {
  const DirIcon = DIR_ICONS[direction]

  /* Skeleton while loading */
  if (!laneState) {
    return (
      <div className="rounded-xl p-4 border border-border bg-card animate-pulse space-y-2">
        <div className="h-4 w-20 bg-muted rounded"/>
        <div className="h-8 w-12 bg-muted rounded"/>
        <div className="h-1.5 w-full bg-muted rounded-full"/>
        <div className="h-3 w-3/4 bg-muted rounded"/>
      </div>
    )
  }

  const q       = laneState.queue_length || 0
  const isGreen = !!laneState.is_green
  const isEmg   = !!laneState.is_emergency

  /* Colour thresholds */
  const qColor  = q <= 4 ? '#22c55e' : q <= 12 ? '#f59e0b' : '#ef4444'
  const qLabel  = q <= 4 ? 'Light'   : q <= 12 ? 'Moderate': 'Heavy'
  const progress = Math.min((q / 20) * 100, 100)

  const arrived = laneState.total_vehicles_arrived || 0
  const cleared = laneState.total_vehicles_cleared || 0
  const wait    = (laneState.current_wait_time_seconds || 0).toFixed(1)

  return (
    <motion.div
      layout
      className={cn(
        'rounded-xl p-4 border transition-all duration-400 space-y-3',
        isEmg   ? 'border-red-700/60 bg-red-950/25'
        : isGreen ? 'border-emerald-700/40 bg-emerald-950/10'
        : 'border-border bg-card'
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <DirIcon size={13} className="text-muted-foreground"/>
          <span className="text-sm font-semibold">{DIR_NAMES[direction]}</span>
          {isEmg && (
            <span className="inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded-full
              bg-red-500/20 text-red-400 border border-red-700/40 animate-pulse">
              <Siren size={10}/> EMERGENCY
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <SignalDot isGreen={isGreen} isEmg={isEmg}/>
          <span className={cn(
            'text-xs font-bold px-2 py-0.5 rounded-full border',
            isEmg   ? 'bg-red-950/50    text-red-300    border-red-700/40'
            : isGreen ? 'bg-emerald-950/50 text-emerald-300 border-emerald-700/40'
            : 'bg-red-950/50 text-red-300 border-red-700/40'
          )}>
            {isEmg ? 'PRIORITY' : isGreen ? 'GO' : 'STOP'}
          </span>
        </div>
      </div>

      {/* Queue count */}
      <div className="flex items-end gap-2">
        <motion.span
          key={q}
          initial={{ scale: 1.2 }}
          animate={{ scale: 1 }}
          transition={{ duration: 0.2 }}
          className="text-4xl font-black font-display leading-none"
          style={{ color: qColor }}
        >
          {q}
        </motion.span>
        <div className="pb-1 space-y-0.5">
          <span className="text-xs text-muted-foreground block">vehicles queued</span>
          <span className="text-[10px] font-semibold" style={{ color: qColor }}>{qLabel} traffic</span>
        </div>
      </div>

      {/* Queue fill bar */}
      <div>
        <div className="flex justify-between text-[10px] text-muted-foreground mb-1">
          <span>Queue fill</span>
          <span>{q}/20 max</span>
        </div>
        <div className="w-full h-2 bg-border rounded-full overflow-hidden">
          <motion.div
            className="h-full rounded-full"
            style={{ backgroundColor: qColor }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.5 }}
          />
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-1 text-[10px] text-muted-foreground">
        <div className="flex flex-col items-center py-1.5 rounded-lg bg-muted/40">
          <TrendingDown size={10} className="mb-0.5"/>
          <span className="font-bold text-foreground text-xs">{arrived}</span>
          <span>arrived</span>
        </div>
        <div className="flex flex-col items-center py-1.5 rounded-lg bg-muted/40">
          <TrendingUp size={10} className="mb-0.5"/>
          <span className="font-bold text-foreground text-xs">{cleared}</span>
          <span>cleared</span>
        </div>
        <div className="flex flex-col items-center py-1.5 rounded-lg bg-muted/40">
          <Timer size={10} className="mb-0.5"/>
          <span className="font-bold text-foreground text-xs">{wait}s</span>
          <span>wait</span>
        </div>
      </div>
    </motion.div>
  )
}

LaneCard.propTypes = {
  direction: PropTypes.string.isRequired,
  laneState: PropTypes.object,
}
