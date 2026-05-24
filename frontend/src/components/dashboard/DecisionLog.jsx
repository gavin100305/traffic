import React, { useEffect, useRef } from 'react'
import PropTypes from 'prop-types'
import { motion, AnimatePresence } from 'framer-motion'
import { ActivitySquare, Siren, ShieldAlert, Bot } from 'lucide-react'
import { useSimulationContext } from '@/context/SimulationContext'

export default function DecisionLog({ log }) {
  const containerRef = useRef(null)
  const { dispatch } = useSimulationContext()

  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = 0
    }
  }, [log.length])

  const handleClear = () => {
    dispatch({ type: 'RESET' })
  }

  return (
    <div className="rounded-xl border border-border bg-card p-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <ActivitySquare size={14} className="text-muted-foreground"/>
          <span className="text-sm font-semibold">Decision Log</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground bg-secondary px-1.5 py-0.5 rounded">
            {log.length}
          </span>
          <button
            onClick={handleClear}
            className="text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            Clear
          </button>
        </div>
      </div>

      {/* Log entries */}
      <div ref={containerRef} className="space-y-0.5 max-h-[220px] overflow-y-auto">
        <AnimatePresence>
          {log.length === 0 && (
            <div className="text-xs text-muted-foreground italic text-center py-4">
              Waiting for decisions...
            </div>
          )}
          {log.map((entry, i) => {
            const reasonStr = typeof entry === 'string' ? entry : entry.reason || ''
            const isEmergency = reasonStr.toLowerCase().includes('emergency')
            const isRule = reasonStr.toLowerCase().includes('rule') || reasonStr.toLowerCase().includes('override')

            return (
              <motion.div
                key={`${reasonStr}-${log.length - i}`}
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="flex items-start gap-2 py-1.5 border-b border-border/40 last:border-0"
              >
                {isEmergency
                  ? <Siren size={12} className="text-red-400 mt-0.5 shrink-0"/>
                  : isRule
                  ? <ShieldAlert size={12} className="text-amber-400 mt-0.5 shrink-0"/>
                  : <Bot size={12} className="text-emerald-400 mt-0.5 shrink-0"/>
                }
                <span className="text-xs text-muted-foreground leading-relaxed font-mono">
                  {reasonStr}
                </span>
              </motion.div>
            )
          })}
        </AnimatePresence>
      </div>
    </div>
  )
}

DecisionLog.propTypes = {
  log: PropTypes.array.isRequired
}
