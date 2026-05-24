import React from 'react'
import PropTypes from 'prop-types'
import { Hash, Car, CheckCircle, Clock, BarChart2, Repeat2 } from 'lucide-react'
import AnimatedCounter from '@/components/shared/AnimatedCounter'

const CARDS = [
  {
    Icon: Hash,
    label: 'Ticks',
    key: 'total_ticks',
    decimals: 0,
    suffix: '',
    tip: 'Simulation steps elapsed',
  },
  {
    Icon: Car,
    label: 'Arrived',
    key: 'total_vehicles_arrived',
    decimals: 0,
    suffix: '',
    tip: 'Total vehicles that entered the intersection',
  },
  {
    Icon: CheckCircle,
    label: 'Cleared',
    key: 'total_vehicles_cleared',
    decimals: 0,
    suffix: '',
    tip: 'Total vehicles that passed through',
  },
  {
    Icon: Clock,
    label: 'Avg Wait',
    key: 'average_wait_time_seconds',
    decimals: 1,
    suffix: 's',
    tip: 'Average time vehicles spend waiting',
  },
  {
    Icon: BarChart2,
    label: 'Peak Queue',
    key: 'peak_queue_length',
    decimals: 0,
    suffix: ' cars',
    tip: 'Highest total queue seen',
  },
  {
    Icon: Repeat2,
    label: 'Phase Switches',
    key: 'phase_switch_count',
    decimals: 0,
    suffix: '',
    tip: 'Number of signal phase changes',
  },
]

export default function StatsPanel({ stats }) {
  return (
    <div className="flex items-stretch divide-x divide-border px-2 py-2 bg-card min-h-[56px]">
      {CARDS.map(({ Icon, label, key, decimals, suffix, tip }) => (
        <div
          key={label}
          title={tip}
          className="flex-1 flex items-center gap-2 px-3 first:pl-3 last:pr-3 min-w-0"
        >
          <Icon size={14} className="text-muted-foreground shrink-0"/>
          <div className="min-w-0">
            <div className="text-[10px] text-muted-foreground truncate leading-tight">{label}</div>
            <div className="text-sm font-bold font-display leading-tight">
              {stats
                ? <AnimatedCounter value={stats[key] ?? 0} decimals={decimals} suffix={suffix}/>
                : <span className="animate-pulse text-muted-foreground text-xs">—</span>
              }
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

StatsPanel.propTypes = {
  stats: PropTypes.object,
}
