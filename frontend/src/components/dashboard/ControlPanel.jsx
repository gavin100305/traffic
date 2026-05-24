import React, { useState, useCallback } from 'react'
import PropTypes from 'prop-types'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Play, Pause, Square, RotateCcw,
  Sun, Car, Moon,
  ArrowUp, ArrowDown, ArrowRight, ArrowLeft,
  Siren, PersonStanding, Loader2, CheckCircle2, XCircle,
  Cpu, Zap, Search
} from 'lucide-react'
import { cn } from '@/lib/utils'
import * as api from '@/lib/api'
import { useSimulationContext } from '@/context/SimulationContext'

const MODE_INFO = {
  normal: '~30% arrival rate · typical city flow',
  rush:   '~55% arrival rate · peak-hour congestion',
  night:  '~12% arrival rate · near-empty roads',
}
const ALGO_DESC = {
  greedy: 'Greedy Best-First: O(1) — instant best-phase pick each tick.',
  astar:  'A* Search: 3-step lookahead — optimal for medium load.',
  bfs:    'Breadth-First: full breadth search — best for teaching comparison.',
}
const DIR_ICONS  = { N: ArrowUp, S: ArrowDown, E: ArrowRight, W: ArrowLeft }
const DIR_NAMES  = { N: 'North', S: 'South', E: 'East', W: 'West' }
const ALGO_ICONS = { greedy: Zap, astar: Cpu, bfs: Search }

/* ── Compact action button ──────────────────────────────────────────────── */
function ActionBtn({ onClick, disabled, loading, icon: Icon, variant = 'default', className = '', children }) {
  const cls = {
    default:   'border-border bg-card hover:bg-secondary text-foreground',
    green:     'border-emerald-800/50 bg-emerald-950/60 hover:bg-emerald-900/60 text-emerald-300',
    red:       'border-red-800/50 bg-red-950/40 hover:bg-red-950/60 text-red-400',
    secondary: 'border-border bg-secondary hover:bg-accent text-muted-foreground',
    amber:     'border-amber-800/50 bg-amber-950/40 hover:bg-amber-950/60 text-amber-300',
  }[variant]

  return (
    <button
      onClick={onClick}
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium',
        'transition-all duration-150 disabled:opacity-40 disabled:cursor-not-allowed',
        cls, className
      )}
    >
      {loading
        ? <Loader2 size={13} className="animate-spin shrink-0"/>
        : Icon && <Icon size={13} className="shrink-0"/>
      }
      {children && <span>{children}</span>}
    </button>
  )
}
ActionBtn.propTypes = {
  onClick: PropTypes.func, disabled: PropTypes.bool, loading: PropTypes.bool,
  icon: PropTypes.elementType, variant: PropTypes.string, className: PropTypes.string, children: PropTypes.node,
}

/* ── Toast ──────────────────────────────────────────────────────────────── */
function Toast({ toasts }) {
  return (
    <div className="absolute top-2 right-2 left-2 z-50 flex flex-col gap-1 pointer-events-none">
      <AnimatePresence>
        {toasts.map(t => (
          <motion.div key={t.id}
            initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
            className={cn(
              'flex items-center gap-2 px-3 py-2 rounded-lg text-xs border shadow-xl pointer-events-auto',
              t.type === 'error'
                ? 'bg-red-950/80 text-red-300 border-red-800/60'
                : 'bg-emerald-950/80 text-emerald-300 border-emerald-800/60'
            )}
          >
            {t.type === 'error'
              ? <XCircle size={12} className="shrink-0"/>
              : <CheckCircle2 size={12} className="shrink-0"/>
            }
            {t.message}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}
Toast.propTypes = { toasts: PropTypes.array }

function SectionLabel({ children }) {
  return <p className="text-[10px] text-muted-foreground/60 font-semibold uppercase tracking-widest mb-2">{children}</p>
}
SectionLabel.propTypes = { children: PropTypes.node }

/* ══════════════════════════════════════════════════════════════════════════ */
export default function ControlPanel({ snapshot, demoMode }) {
  const { dispatch } = useSimulationContext()
  const [loadingKey, setLoadingKey] = useState(null)
  const [toasts,     setToasts]     = useState([])

  const status      = snapshot?.status    || 'stopped'
  const currentMode = snapshot?.mode      || 'normal'
  const currentAlgo = snapshot?.algorithm || 'greedy'
  const isRunning   = status === 'running'
  const isPaused    = status === 'paused'
  const isStopped   = status === 'stopped'

  /* ── Toast helper ───────────────────────────────────────────────────── */
  const toast = useCallback((message, type = 'success') => {
    const id = Date.now() + Math.random()
    setToasts(prev => [...prev, { id, message, type }])
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 3500)
  }, [])

  /* ── Generic wrapper ────────────────────────────────────────────────── */
  const run = useCallback(async (key, apiFn, successMsg, afterFn) => {
    if (demoMode) { toast('Connect backend to use controls', 'error'); return }
    if (loadingKey) return
    setLoadingKey(key)
    try {
      const { data, error } = await apiFn()
      if (error) {
        toast(typeof error === 'string' ? error : (error.message || 'Request failed'), 'error')
      } else {
        // Some endpoints return a snapshot inside data.data (SimulationResponse)
        // Others return the snapshot directly (start/pause/resume/reset)
        const snap = data?.data || data
        // Only update snapshot if the response looks like one (has status field)
        if (snap && 'status' in snap) {
          dispatch({ type: 'SET_SNAPSHOT', payload: snap })
        }
        // If it was stop/reset, re-fetch the actual snapshot
        if (afterFn) await afterFn()
        if (successMsg) toast(successMsg)
      }
    } catch (e) {
      toast(e?.message || 'Unexpected error', 'error')
    } finally {
      setLoadingKey(null)
    }
  }, [demoMode, loadingKey, toast, dispatch])

  /* After stop / reset: re-fetch snapshot so status reflects 'stopped' */
  const refetchSnapshot = useCallback(async () => {
    const { data } = await api.getSimulationStatus()
    if (data) dispatch({ type: 'SET_SNAPSHOT', payload: data })
    const [sRes, cRes] = await Promise.all([api.getStats(), api.getComparison()])
    if (sRes.data) dispatch({ type: 'SET_STATS',      payload: sRes.data })
    if (cRes.data) dispatch({ type: 'SET_COMPARISON', payload: cRes.data })
  }, [dispatch])

  const isLoading = (key) => loadingKey === key

  return (
    <div className="relative rounded-xl border border-border bg-card p-4 space-y-5">
      <Toast toasts={toasts}/>

      {/* ── 1. Simulation controls ────────────────────────────────────── */}
      <div>
        <SectionLabel>Simulation Control</SectionLabel>
        <div className="flex items-center gap-2 flex-wrap">
          <ActionBtn icon={Play} variant="green"
            loading={isLoading('start')} disabled={!isStopped}
            onClick={() => run('start', () => api.startSimulation(currentMode, currentAlgo), 'Simulation started!')}
          >Start</ActionBtn>

          <ActionBtn icon={Pause}
            loading={isLoading('pause')} disabled={!isRunning}
            onClick={() => run('pause', api.pauseSimulation, 'Paused')}
          >Pause</ActionBtn>

          <ActionBtn icon={Play}
            loading={isLoading('resume')} disabled={!isPaused}
            onClick={() => run('resume', api.resumeSimulation, 'Resumed')}
          >Resume</ActionBtn>

          <ActionBtn icon={Square} variant="red"
            loading={isLoading('stop')} disabled={isStopped}
            onClick={() => run('stop', api.stopSimulation, 'Stopped', refetchSnapshot)}
          >Stop</ActionBtn>

          <ActionBtn icon={RotateCcw} variant="secondary"
            loading={isLoading('reset')}
            onClick={async () => {
              await run('reset', api.resetSimulation, 'Reset', refetchSnapshot)
              dispatch({ type: 'RESET' })
            }}
          />
        </div>

        {/* Status pill */}
        <div className="flex items-center gap-2 mt-2.5">
          <motion.div className="w-2 h-2 rounded-full shrink-0"
            animate={{ backgroundColor: isRunning ? '#34d399' : isPaused ? '#fbbf24' : '#6b7280' }}/>
          <span className="text-xs text-muted-foreground capitalize font-mono">
            {status}{snapshot?.tick !== undefined && ` · tick ${snapshot.tick}`}
          </span>
        </div>
      </div>

      {/* ── 2. Traffic Mode ───────────────────────────────────────────── */}
      <div>
        <SectionLabel>Traffic Mode</SectionLabel>
        <div className="grid grid-cols-3 gap-2">
          {[
            { id: 'normal', label: 'Normal',    Icon: Sun },
            { id: 'rush',   label: 'Rush Hour', Icon: Car },
            { id: 'night',  label: 'Night',     Icon: Moon },
          ].map(({ id, label, Icon }) => (
            <button key={id}
              onClick={() => run(`mode-${id}`, () => api.setSimulationMode(id), `Mode → ${label}`)}
              disabled={demoMode || !isRunning}
              className={cn(
                'flex flex-col items-center gap-1.5 py-3 rounded-xl border text-xs font-medium',
                'transition-all duration-150 disabled:cursor-not-allowed disabled:opacity-60',
                currentMode === id
                  ? 'border-foreground/25 bg-foreground/5 text-foreground'
                  : 'border-border text-muted-foreground hover:border-foreground/10 hover:bg-secondary/50'
              )}
            >
              <Icon size={15}/>
              <span>{label}</span>
            </button>
          ))}
        </div>
        <p className="text-[10px] text-muted-foreground text-center mt-1.5 font-mono">
          {MODE_INFO[currentMode]}
        </p>
      </div>

      {/* ── 3. AI Algorithm ──────────────────────────────────────────── */}
      <div>
        <SectionLabel>AI Algorithm</SectionLabel>
        <div className="grid grid-cols-3 gap-2">
          {[
            { id: 'greedy', display: 'Greedy' },
            { id: 'astar',  display: 'A*' },
            { id: 'bfs',    display: 'BFS' },
          ].map(({ id, display }) => {
            const AlgoIcon = ALGO_ICONS[id]
            return (
              <button key={id}
                onClick={() => run(`algo-${id}`, () => api.setSimulationAlgorithm(id), `Algorithm → ${display}`)}
                disabled={demoMode || !isRunning}
                className={cn(
                  'flex flex-col items-center gap-1 py-2.5 rounded-xl border text-xs transition-all duration-150',
                  'disabled:cursor-not-allowed disabled:opacity-60',
                  currentAlgo === id
                    ? 'border-blue-700/50 bg-blue-950/40 text-blue-300 font-bold'
                    : 'border-border text-muted-foreground hover:bg-secondary/50'
                )}
              >
                <AlgoIcon size={13}/>
                <span>{display}</span>
              </button>
            )
          })}
        </div>
        <p className="text-[10px] text-muted-foreground mt-1.5 font-mono leading-relaxed">
          {ALGO_DESC[currentAlgo]}
        </p>
      </div>

      {/* ── 4. Inject Vehicles ───────────────────────────────────────── */}
      <div>
        <SectionLabel>Inject Vehicles (+3 cars per lane)</SectionLabel>
        <div className="grid grid-cols-2 gap-2">
          {['N', 'E', 'S', 'W'].map(dir => {
            const Icon = DIR_ICONS[dir]
            const key  = `add-${dir}`
            return (
              <button key={dir}
                onClick={() => run(key, () => api.addVehicles(dir, 3), `+3 → ${DIR_NAMES[dir]}`)}
                disabled={demoMode || !!loadingKey || isStopped}
                className={cn(
                  'flex items-center justify-center gap-2 py-2.5 rounded-xl border text-xs',
                  'border-border bg-card hover:bg-secondary transition-all duration-150',
                  'disabled:opacity-50 disabled:cursor-not-allowed text-foreground'
                )}
              >
                {isLoading(key) ? <Loader2 size={12} className="animate-spin"/> : <Icon size={12}/>}
                {DIR_NAMES[dir]}
              </button>
            )
          })}
        </div>
        <p className="text-[10px] text-muted-foreground mt-1.5 font-mono text-center">
          Simulates a burst of traffic arriving from that direction
        </p>
      </div>

      {/* ── 5. Emergency Override ────────────────────────────────────── */}
      <div>
        <SectionLabel>Emergency Vehicle Override</SectionLabel>
        {snapshot?.emergency_direction ? (
          <div className="flex items-center justify-between p-3 rounded-xl border border-red-800/50 bg-red-950/30">
            <div className="flex items-center gap-2">
              <Siren size={14} className="text-red-400 animate-pulse"/>
              <div>
                <p className="text-sm font-medium text-red-300">Active — Lane {snapshot.emergency_direction}</p>
                <p className="text-xs text-red-400/60">All other lanes are stopped</p>
              </div>
            </div>
            <ActionBtn variant="red" icon={XCircle}
              loading={isLoading('clear-emg')} disabled={demoMode}
              onClick={() => run('clear-emg', api.clearEmergency, 'Emergency cleared')}
            >Clear</ActionBtn>
          </div>
        ) : (
          <div className="grid grid-cols-4 gap-2">
            {['N', 'S', 'E', 'W'].map(dir => (
              <button key={dir}
                onClick={() => run(`emg-${dir}`, () => api.triggerEmergency(dir), `Emergency → ${dir}`)}
                disabled={demoMode || !!loadingKey || isStopped}
                className={cn(
                  'flex flex-col items-center gap-1 py-3 rounded-xl border text-xs font-bold',
                  'border-red-900/40 bg-red-950/20 text-red-400 hover:bg-red-950/40',
                  'transition-all disabled:opacity-40 disabled:cursor-not-allowed'
                )}
              >
                {isLoading(`emg-${dir}`)
                  ? <Loader2 size={13} className="animate-spin"/>
                  : <Siren size={13}/>
                }
                <span>{dir}</span>
              </button>
            ))}
          </div>
        )}
        <p className="text-[10px] text-muted-foreground mt-1.5 font-mono text-center">
          Forces the selected lane green immediately, overriding AI decisions
        </p>
      </div>

      {/* ── 6. Pedestrian Crossing ───────────────────────────────────── */}
      <div>
        <SectionLabel>Pedestrian Crossing</SectionLabel>
        {snapshot?.pedestrian_requested ? (
          <div className="flex items-center justify-center gap-2 py-3 rounded-xl border border-amber-800/40 bg-amber-950/30">
            <div className="w-2 h-2 rounded-full bg-amber-400 animate-pulse"/>
            <span className="text-xs text-amber-300 font-medium">
              Pedestrian crossing queued — activates next cycle
            </span>
          </div>
        ) : (
          <ActionBtn icon={PersonStanding}
            loading={isLoading('ped')} disabled={demoMode || isStopped}
            className="w-full justify-center py-3 rounded-xl"
            onClick={() => run('ped', api.requestPedestrian, 'Pedestrian crossing queued')}
          >Request Pedestrian Crossing</ActionBtn>
        )}
        <p className="text-[10px] text-muted-foreground mt-1.5 font-mono text-center">
          Queues a pedestrian phase — all vehicles stop for crossings
        </p>
      </div>
    </div>
  )
}

ControlPanel.propTypes = {
  snapshot: PropTypes.object,
  demoMode: PropTypes.bool,
}
