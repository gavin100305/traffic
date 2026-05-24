import React, { useState, useEffect, useCallback, useRef } from 'react'
import { AlertTriangle, Wifi } from 'lucide-react'
import DashboardNav      from '@/components/dashboard/DashboardNav'
import IntersectionCanvas from '@/components/dashboard/IntersectionCanvas'
import LaneCard           from '@/components/dashboard/LaneCard'
import PhaseIndicator     from '@/components/dashboard/PhaseIndicator'
import DecisionLog        from '@/components/dashboard/DecisionLog'
import StatsPanel         from '@/components/dashboard/StatsPanel'
import ComparisonChart    from '@/components/dashboard/ComparisonChart'
import ControlPanel       from '@/components/dashboard/ControlPanel'
import RuleEnginePanel    from '@/components/dashboard/RuleEnginePanel'

import { useSimulationContext } from '@/context/SimulationContext'
import useWebSocket             from '@/hooks/useWebSocket'
import { getHealth, getStats, getComparison, getSimulationStatus } from '@/lib/api'

/* ─── Demo mode data generator ──────────────────────────────────────────── */
let _tick = 0
const BASES = { N: 6, S: 4, E: 8, W: 3 }

function genDemo(tick) {
  const phase    = Math.floor(tick / 18) % 2
  const phaseSec = tick % 18
  const lanes    = {}

  for (const dir of ['N', 'S', 'E', 'W']) {
    const isGreen = (phase === 0 && (dir === 'N' || dir === 'S')) ||
                    (phase === 1 && (dir === 'E' || dir === 'W'))
    const base  = BASES[dir]
    const build = isGreen ? 0 : phaseSec * 0.45
    const drain = isGreen ? phaseSec * 0.7 : 0
    const q     = Math.max(0, Math.round(base + build - drain))
    lanes[dir] = {
      direction: dir,
      queue_length:            Math.min(q, 20),
      total_vehicles_arrived:  tick * 2 + (dir === 'E' ? 4 : 2),
      total_vehicles_cleared:  Math.floor(tick * 1.6),
      current_wait_time_seconds: isGreen ? Math.max(0, (18 - phaseSec) * 0.5) : phaseSec * 0.8,
      is_green:    isGreen,
      is_emergency: false,
    }
    BASES[dir] = isGreen
      ? Math.max(1,  BASES[dir] - 0.08)
      : Math.min(16, BASES[dir] + 0.04)
  }

  return {
    tick,
    timestamp: Date.now() / 1000,
    current_phase:      phase,
    current_phase_name: phase === 0 ? 'North-South Green' : 'East-West Green',
    phase_duration_seconds: phaseSec,
    lanes,
    total_vehicles_waiting: Object.values(lanes).reduce((s, l) => s + l.queue_length, 0),
    mode:                  'normal',
    status:                'running',
    emergency_direction:   null,
    pedestrian_requested:  false,
    ai_decision_reason:    `Greedy AI: ${phase === 0 ? 'N-S' : 'E-W'} green — score ${(6 + Math.sin(tick * 0.3) * 1.5).toFixed(1)}`,
    rule_triggered:        null,
    algorithm:             'greedy',
  }
}

/* ═══════════════════════════════════════════════════════════════════════════ */
export default function DashboardPage() {
  const { snapshot, stats, comparison, log, dispatch } = useSimulationContext()
  const [demoMode,    setDemoMode]    = useState(null)   // null=checking
  const demoTimerRef  = useRef(null)
  const pollTimerRef  = useRef(null)

  const wsUrl = import.meta.env.VITE_WS_URL || 'ws://localhost:8000/ws'

  /* ── WebSocket callbacks ───────────────────────────────────────────────── */
  const onWsMessage = useCallback((data) => {
    if (data?.type === 'pong') return
    // Backend sends the full IntersectionStateSnapshot each tick
    dispatch({ type: 'SET_SNAPSHOT', payload: data })
  }, [dispatch])

  const onWsOpen  = useCallback(() => dispatch({ type: 'SET_CONNECTED', payload: true  }), [dispatch])
  const onWsClose = useCallback(() => dispatch({ type: 'SET_CONNECTED', payload: false }), [dispatch])

  const { status: wsStatus, connect, disconnect } = useWebSocket(wsUrl, {
    onMessage:   onWsMessage,
    onOpen:      onWsOpen,
    onClose:     onWsClose,
    autoConnect: false,   // controlled manually after health-check
  })

  /* ── Poll analytics (stats + comparison) while live ───────────────────── */
  const startPolling = useCallback(() => {
    pollTimerRef.current = setInterval(async () => {
      const [sRes, cRes] = await Promise.all([getStats(), getComparison()])
      if (sRes.data) dispatch({ type: 'SET_STATS',      payload: sRes.data })
      if (cRes.data) dispatch({ type: 'SET_COMPARISON', payload: cRes.data })
    }, 4000)
  }, [dispatch])

  /* ── Startup: health-check → demo or live ─────────────────────────────── */
  useEffect(() => {
    let cancelled = false

    const init = async () => {
      try {
        const { data, error } = await getHealth()
        if (cancelled) return

        if (!data || error) {
          setDemoMode(true)
          return
        }

        // Backend alive — fetch current state first, then connect WS
        setDemoMode(false)
        const statusRes = await getSimulationStatus()
        if (statusRes.data && !cancelled) {
          dispatch({ type: 'SET_SNAPSHOT', payload: statusRes.data })
        }
        connect()
        startPolling()
      } catch {
        if (!cancelled) setDemoMode(true)
      }
    }

    init()

    return () => {
      cancelled = true
      clearInterval(pollTimerRef.current)
      clearInterval(demoTimerRef.current)
      disconnect()
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  /* ── Demo ticker ──────────────────────────────────────────────────────── */
  useEffect(() => {
    if (demoMode !== true) return
    _tick = 0
    Object.assign(BASES, { N: 6, S: 4, E: 8, W: 3 })

    demoTimerRef.current = setInterval(() => {
      _tick += 1
      const snap = genDemo(_tick)
      dispatch({ type: 'SET_SNAPSHOT', payload: snap })

      if (_tick % 6 === 0) {
        dispatch({ type: 'SET_STATS', payload: {
          total_ticks:              _tick,
          total_vehicles_arrived:   _tick * 4,
          total_vehicles_cleared:   _tick * 3,
          average_queue_length:     5.2,
          average_wait_time_seconds:11.4,
          peak_queue_length:        18,
          phase_switch_count:       Math.floor(_tick / 18),
        }})
        dispatch({ type: 'SET_COMPARISON', payload: {
          ai_vehicles_cleared:          _tick * 3,
          fixed_timer_vehicles_cleared: Math.floor(_tick * 2.4),
          ai_average_wait:              11.4,
          fixed_timer_average_wait:     16.2,
          efficiency_gain_percent:      29.6,
        }})
      }
    }, 2000)

    return () => clearInterval(demoTimerRef.current)
  }, [demoMode, dispatch])

  /* ── Loading splash ───────────────────────────────────────────────────── */
  if (demoMode === null) {
    return (
      <div className="h-screen flex flex-col items-center justify-center bg-background gap-3">
        <div className="w-7 h-7 border-2 border-primary border-t-transparent rounded-full animate-spin"/>
        <span className="text-sm text-muted-foreground">Connecting to SmartFlow backend…</span>
      </div>
    )
  }

  return (
    <div className="h-screen flex flex-col bg-background overflow-hidden">

      <DashboardNav snapshot={snapshot} demoMode={demoMode} wsStatus={wsStatus}/>

      {/* Status banners */}
      {demoMode && (
        <div className="flex items-center justify-center gap-2 px-4 py-1.5
          bg-amber-950/50 border-b border-amber-800/40 shrink-0">
          <AlertTriangle size={12} className="text-amber-400"/>
          <span className="text-xs text-amber-400">
            Demo Mode — backend offline. Showing live simulation at 2 s/tick. Controls are view-only.
          </span>
        </div>
      )}
      {!demoMode && wsStatus === 'open' && (
        <div className="flex items-center justify-center gap-2 px-4 py-1.5
          bg-emerald-950/50 border-b border-emerald-800/40 shrink-0">
          <Wifi size={12} className="text-emerald-400"/>
          <span className="text-xs text-emerald-400">
            Connected to backend — Press Start to begin simulation
          </span>
        </div>
      )}

      {/* Main layout */}
      <div className="flex flex-1 overflow-hidden min-h-0">

        {/* ── Left: canvas + lanes + controls ─────────────────────────── */}
        <div className="flex-1 overflow-y-auto min-w-0">
          <div className="p-4 space-y-4">
            <div className="flex justify-center">
              <div className="w-full max-w-3xl">
                <IntersectionCanvas snapshot={snapshot} demoMode={demoMode}/>
              </div>
            </div>

            {/* Lane cards 2×2 */}
            <div className="grid grid-cols-2 gap-3">
              {['N', 'S', 'E', 'W'].map(dir => (
                <LaneCard key={dir} direction={dir} laneState={snapshot?.lanes?.[dir]}/>
              ))}
            </div>

            <ControlPanel snapshot={snapshot} demoMode={demoMode}/>
          </div>
        </div>

        {/* ── Right: info panels ───────────────────────────────────────── */}
        <div className="hidden lg:flex flex-col w-[340px] xl:w-[380px] border-l border-border overflow-y-auto shrink-0">
          <div className="p-4 space-y-4">
            <PhaseIndicator snapshot={snapshot} demoMode={demoMode}/>
            <DecisionLog log={log}/>
            <RuleEnginePanel snapshot={snapshot}/>
            <ComparisonChart comparison={comparison}/>
          </div>
        </div>
      </div>

      {/* Stats strip */}
      <div className="border-t border-border shrink-0">
        <StatsPanel stats={stats}/>
      </div>
    </div>
  )
}
