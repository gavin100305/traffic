import React from 'react'
import PropTypes from 'prop-types'
import { motion } from 'framer-motion'
import { TrendingUp } from 'lucide-react'
import { cn } from '@/lib/utils'

export default function ComparisonChart({ comparison }) {
  const gain = comparison?.efficiency_gain_percent || 0
  const isPositive = gain > 0

  const rows = [
    {
      label: 'Vehicles Cleared',
      ai:    comparison?.ai_vehicles_cleared || 0,
      fixed: comparison?.fixed_timer_vehicles_cleared || 0,
      higher: true,
    },
    {
      label: 'Avg Wait (s)',
      ai:    comparison?.ai_average_wait || 0,
      fixed: comparison?.fixed_timer_average_wait || 0,
      higher: false,
    },
  ]

  return (
    <div className="rounded-xl border border-border bg-card p-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <TrendingUp size={14} className="text-muted-foreground"/>
          <span className="text-sm font-semibold">AI vs Fixed Timer</span>
        </div>
        {comparison ? (
          <span className={cn(
            'text-sm font-bold px-2 py-0.5 rounded',
            isPositive ? 'text-emerald-400' : 'text-red-400'
          )}>
            {isPositive ? '+' : ''}{gain.toFixed(1)}%
          </span>
        ) : (
          <div className="animate-pulse h-5 w-14 bg-muted rounded"/>
        )}
      </div>

      {/* Comparison bars */}
      {comparison ? (
        <div className="space-y-4">
          {rows.map(({ label, ai, fixed, higher }) => {
            const max = Math.max(ai, fixed, 1)
            return (
              <div key={label}>
                <div className="flex justify-between text-xs text-muted-foreground mb-2">
                  <span>{label}</span>
                  <div className="flex gap-3">
                    <span className="text-blue-400">
                      AI: {typeof ai === 'number' ? (ai % 1 ? ai.toFixed(1) : ai) : 0}
                    </span>
                    <span className="text-zinc-500">
                      Fixed: {typeof fixed === 'number' ? (fixed % 1 ? fixed.toFixed(1) : fixed) : 0}
                    </span>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-zinc-500 w-7 shrink-0">AI</span>
                    <div className="flex-1 h-1.5 bg-border rounded-full overflow-hidden">
                      <motion.div
                        className="h-full rounded-full bg-blue-500"
                        animate={{ width: `${(ai / max) * 100}%` }}
                        transition={{ duration: 0.8 }}
                      />
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-zinc-500 w-7 shrink-0">Fix</span>
                    <div className="flex-1 h-1.5 bg-border rounded-full overflow-hidden">
                      <motion.div
                        className="h-full rounded-full bg-zinc-600"
                        animate={{ width: `${(fixed / max) * 100}%` }}
                        transition={{ duration: 0.8 }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        <div className="animate-pulse space-y-4">
          {[1, 2].map(i => (
            <div key={i} className="space-y-2">
              <div className="h-3 w-32 bg-muted rounded"/>
              <div className="h-1.5 w-full bg-muted rounded-full"/>
              <div className="h-1.5 w-3/4 bg-muted rounded-full"/>
            </div>
          ))}
        </div>
      )}

      {/* Legend */}
      {comparison && (
        <div className="flex gap-4 mt-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <div className="w-2.5 h-1.5 rounded-full bg-blue-500"/>
            AI Optimized
          </span>
          <span className="flex items-center gap-1.5">
            <div className="w-2.5 h-1.5 rounded-full bg-zinc-600"/>
            Fixed Timer
          </span>
        </div>
      )}
    </div>
  )
}

ComparisonChart.propTypes = {
  comparison: PropTypes.object,
}
