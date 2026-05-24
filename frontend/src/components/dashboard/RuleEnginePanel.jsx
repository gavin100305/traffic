import React from 'react'
import PropTypes from 'prop-types'
import { motion } from 'framer-motion'
import { Siren, Timer, PersonStanding, TriangleAlert, Lock, Moon, Bot } from 'lucide-react'

const RULES = [
  { id: 'emergency_override',    priority: 1, Icon: Siren,          label: 'Emergency Override',   desc: 'Immediate green for emergency lane' },
  { id: 'min_green_time',        priority: 2, Icon: Timer,          label: 'Min Green Time',        desc: 'Hold phase minimum 8 seconds' },
  { id: 'pedestrian_request',    priority: 3, Icon: PersonStanding, label: 'Pedestrian Request',    desc: 'Switch to pedestrian phase' },
  { id: 'critical_queue',        priority: 4, Icon: TriangleAlert,  label: 'Critical Queue',        desc: 'Serve lane at 75%+ capacity' },
  { id: 'starvation_prevention', priority: 5, Icon: Lock,           label: 'Starvation Prevention', desc: 'Force green after 90s red' },
  { id: 'max_red_time',          priority: 6, Icon: Moon,           label: 'Night Mode Extension',  desc: 'Extend phase to 30s minimum' },
]

export default function RuleEnginePanel({ snapshot }) {
  const activeRuleId = snapshot?.rule_triggered || null

  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm font-semibold">Rule Engine</span>
        <span className="text-xs text-muted-foreground px-1.5 py-0.5 rounded bg-secondary">
          Priority Order
        </span>
      </div>

      <div className="flex flex-col">
        {RULES.map(({ id, priority, Icon, label, desc }) => {
          const isActive = id === activeRuleId
          return (
            <div
              key={id}
              className={`flex items-center gap-3 py-2.5 border-b border-border/40 last:border-0 transition-opacity ${isActive ? 'opacity-100' : 'opacity-60'}`}
            >
              <span className="text-xs font-mono text-muted-foreground/50 w-4 shrink-0 text-center">
                {priority}
              </span>

              <motion.div
                className="w-2 h-2 rounded-full shrink-0"
                animate={{
                  backgroundColor: isActive ? '#dc2626' : 'var(--border)',
                  boxShadow: isActive ? '0 0 8px #dc262699' : 'none',
                }}
                transition={{ duration: 0.3 }}
              />

              <Icon size={13} className={isActive ? 'text-foreground' : 'text-muted-foreground/50'}/>

              <div className="flex-1 min-w-0">
                <span className={`text-sm ${isActive ? 'text-foreground font-medium' : 'text-muted-foreground'}`}>
                  {label}
                </span>
                {isActive && id === 'min_green_time' && (
                  <span className="text-xs text-amber-400 ml-2">
                    {snapshot?.phase_duration_seconds || 0}/8s
                  </span>
                )}
              </div>

              {isActive && (
                <motion.span
                  initial={{ opacity: 0, scale: 0.85 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="text-xs font-bold text-red-400 uppercase tracking-wide shrink-0"
                >
                  Active
                </motion.span>
              )}
            </div>
          )
        })}
      </div>

      <div className="mt-3 pt-3 border-t border-border flex items-center gap-2">
        <Bot size={11} className="text-emerald-400 shrink-0"/>
        <span className="text-xs text-muted-foreground font-mono">
          {activeRuleId
            ? `Rule active: ${RULES.find(r => r.id === activeRuleId)?.label}`
            : 'No rule active — AI Search deciding'
          }
        </span>
      </div>
    </div>
  )
}

RuleEnginePanel.propTypes = {
  snapshot: PropTypes.object
}
