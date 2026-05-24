import React from 'react'
import PropTypes from 'prop-types'
import { motion } from 'framer-motion'
import { cn } from '@/lib/utils'

const CAR_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#06b6d4']
const GREEN_DIRS = { 0: ['N', 'S'], 1: ['E', 'W'], 2: ['N', 'S'], 3: [] }

function resolveSignal(dir, snap) {
  if (!snap) return 'off'
  if (snap.emergency_direction === dir) return 'emergency'
  if (snap.current_phase === 3)         return 'red'
  if ((GREEN_DIRS[snap.current_phase] || []).includes(dir)) return 'green'
  return 'red'
}

const colorForQ = (count) => count >= 12 ? '#ef4444' : count >= 5 ? '#f59e0b' : '#22c55e'

function Box3D({ x, y, z = 0, w, l, h, color, topColor, faceClass, topClass, className = '', children }) {
  return (
    <motion.div
      className={cn("absolute", className)}
      style={{ width: w, height: l, transformStyle: 'preserve-3d', x, y }}
      initial={false}
      transition={{ duration: 0.4 }}
    >
      <div className="absolute top-0 left-0 bg-black/20 dark:bg-black/60 blur-[6px]" style={{ width: w, height: l, transform: `translateZ(${z}px)` }} />
      <div className={cn("absolute top-0 left-0 border border-black/10 dark:border-white/10", topClass)} style={{ width: w, height: l, backgroundColor: topColor || color, transform: `translateZ(${z + h}px)` }}>
        {children}
      </div>
      <div className={cn("absolute bottom-0 left-0", faceClass)} style={{ width: w, height: h, backgroundColor: color, filter: 'brightness(0.5)', transformOrigin: 'bottom', transform: `translateZ(${z}px) rotateX(-90deg)` }} />
      <div className={cn("absolute top-0 right-0", faceClass)} style={{ width: h, height: l, backgroundColor: color, filter: 'brightness(0.3)', transformOrigin: 'right', transform: `translateZ(${z}px) rotateY(90deg)` }} />
      <div className={cn("absolute top-0 left-0", faceClass)} style={{ width: w, height: h, backgroundColor: color, filter: 'brightness(1.1)', transformOrigin: 'top', transform: `translateZ(${z}px) rotateX(90deg)` }} />
      <div className={cn("absolute top-0 left-0", faceClass)} style={{ width: h, height: l, backgroundColor: color, filter: 'brightness(0.8)', transformOrigin: 'left', transform: `translateZ(${z}px) rotateY(-90deg)` }} />
    </motion.div>
  )
}
Box3D.propTypes = { x: PropTypes.number, y: PropTypes.number, z: PropTypes.number, w: PropTypes.number, l: PropTypes.number, h: PropTypes.number, color: PropTypes.string, topColor: PropTypes.string, faceClass: PropTypes.string, topClass: PropTypes.string, className: PropTypes.string, children: PropTypes.node }

function Signal3D({ x, y, state }) {
  const c = state === 'green' ? '#22c55e' : state === 'red' || state === 'emergency' ? '#ef4444' : '#64748b'
  const isBlinking = state === 'emergency'

  return (
    <div className="absolute" style={{ transform: `translate3d(${x}px, ${y}px, 0)`, transformStyle: 'preserve-3d' }}>
      <Box3D x={0} y={0} w={6} l={6} h={40} faceClass="bg-zinc-400 dark:bg-[#18181b]" topClass="bg-zinc-300 dark:bg-[#27272a]" />
      <Box3D x={-3} y={-3} z={40} w={12} l={12} h={24} faceClass="bg-zinc-800 dark:bg-[#09090b]" topClass="bg-zinc-700 dark:bg-[#18181b]">
        <motion.div className="absolute inset-0.5 rounded-sm" style={{ backgroundColor: c, boxShadow: `0 0 15px 2px ${c}` }}
          animate={{ opacity: isBlinking ? [1, 0.2, 1] : 1 }} transition={{ duration: 0.5, repeat: Infinity }} />
      </Box3D>
    </div>
  )
}
Signal3D.propTypes = { x: PropTypes.number, y: PropTypes.number, state: PropTypes.string }

function FloatingLabel({ x, y, text, color }) {
  return (
    <div className="absolute" style={{ left: x, top: y, transformStyle: 'preserve-3d', transform: 'translateZ(60px)' }}>
       <div className="flex flex-col items-center justify-center whitespace-nowrap" style={{ transform: 'rotateZ(45deg) rotateX(-60deg) translate(-50%, -100%)' }}>
          <div className="bg-white/90 dark:bg-black/80 backdrop-blur-md font-mono text-[10px] font-bold px-2 py-1 rounded shadow-xl border" style={{ color, borderColor: color }}>
            {text}
          </div>
          <div className="w-0.5 h-6 opacity-50" style={{ backgroundColor: color }} />
       </div>
    </div>
  )
}
FloatingLabel.propTypes = { x: PropTypes.number, y: PropTypes.number, text: PropTypes.string, color: PropTypes.string }

function QueuedCars({ dir, q, isEmg }) {
  const count = Math.min(Math.ceil(q / 2), 5)
  const cars = Array.from({ length: count })

  const isVertical = dir === 'N' || dir === 'S'
  const w = isVertical ? 20 : 40
  const l = isVertical ? 40 : 20

  return cars.map((_, i) => {
    let x, y;
    if (dir === 'N') { x = 260; y = 190 - i * 50 }
    if (dir === 'S') { x = 320; y = 370 + i * 50 }
    if (dir === 'E') { x = 370 + i * 50; y = 260 }
    if (dir === 'W') { x = 190 - i * 50; y = 320 }

    const isThisEmg = i === 0 && isEmg
    const c = isThisEmg ? '#ef4444' : CAR_COLORS[(i + (dir === 'N' ? 0 : dir === 'S' ? 1 : dir === 'E' ? 2 : 3)) % CAR_COLORS.length]
    
    return (
      <Box3D key={i} x={x} y={y} w={w} l={l} h={14} color={c}>
        {isThisEmg && <motion.div className="w-full h-full bg-white/50" animate={{ opacity: [1,0,1] }} transition={{ duration: 0.5, repeat: Infinity }} />}
      </Box3D>
    )
  })
}
QueuedCars.propTypes = { dir: PropTypes.string, q: PropTypes.number, isEmg: PropTypes.bool }

function MovingCar({ dir, delay }) {
  let initial, animate;
  if (dir === 'N') { initial = { y: 200 }; animate = { y: 650 } }
  else if (dir === 'S') { initial = { y: 360 }; animate = { y: -50 } }
  else if (dir === 'E') { initial = { x: 360 }; animate = { x: -50 } }
  else if (dir === 'W') { initial = { x: 200 }; animate = { x: 650 } }

  const isVertical = dir === 'N' || dir === 'S'
  const w = isVertical ? 20 : 40
  const l = isVertical ? 40 : 20
  
  const x = dir === 'N' ? 260 : dir === 'S' ? 320 : undefined
  const y = dir === 'E' ? 260 : dir === 'W' ? 320 : undefined

  if (isVertical) {
    initial.x = x; animate.x = x;
  } else {
    initial.y = y; animate.y = y;
  }

  const color = dir === 'N' ? CAR_COLORS[0] : dir === 'S' ? CAR_COLORS[1] : dir === 'E' ? CAR_COLORS[2] : CAR_COLORS[3]

  return (
    <motion.div
      className="absolute"
      style={{ transformStyle: 'preserve-3d' }}
      initial={initial}
      animate={animate}
      transition={{ duration: 1.5, repeat: Infinity, ease: 'linear', delay }}
    >
      <Box3D x={0} y={0} w={w} l={l} h={14} color={color} />
    </motion.div>
  )
}
MovingCar.propTypes = { dir: PropTypes.string, delay: PropTypes.number }

/* ═════════════════════════════════════════════════════════════════════════ */
const IntersectionCanvas = React.memo(function IntersectionCanvas({ snapshot }) {
  const signals = {
    N: resolveSignal('N', snapshot),
    S: resolveSignal('S', snapshot),
    E: resolveSignal('E', snapshot),
    W: resolveSignal('W', snapshot),
  }

  const q = (dir) => Math.min(snapshot?.lanes?.[dir]?.queue_length || 0, 20)
  const emg = (dir) => !!snapshot?.lanes?.[dir]?.is_emergency

  const status = snapshot?.status || 'stopped'
  const tick = snapshot?.tick

  return (
    <div className="relative w-full h-[500px] xl:h-[600px] bg-gradient-to-b from-zinc-100 to-zinc-200 dark:from-[#09090b] dark:to-[#121214] rounded-2xl border border-black/5 dark:border-white/10 overflow-hidden flex items-center justify-center shadow-xl dark:shadow-2xl">
      
      {/* ── HUD Overlay Top ──────────────────────────────────────────── */}
      <div className="absolute inset-x-0 top-0 p-5 flex justify-between pointer-events-none z-10">
        <div className="bg-white/80 dark:bg-black/50 backdrop-blur-xl border border-black/10 dark:border-white/10 px-4 py-2 rounded-full flex items-center gap-2 shadow-lg dark:shadow-2xl">
          <div className={cn("w-2 h-2 rounded-full", status === 'running' ? 'bg-emerald-500 dark:bg-emerald-400 animate-pulse' : status === 'paused' ? 'bg-amber-500 dark:bg-amber-400' : 'bg-zinc-400 dark:bg-zinc-500')} />
          <span className="text-[11px] font-bold text-zinc-800 dark:text-white tracking-widest uppercase">
            {status === 'running' ? 'Live System' : status === 'paused' ? 'System Paused' : 'System Offline'}
          </span>
        </div>
        <div className="bg-white/80 dark:bg-black/50 backdrop-blur-xl border border-black/10 dark:border-white/10 px-4 py-2 rounded-full shadow-lg dark:shadow-2xl flex items-center">
          <span className="text-[11px] font-bold text-zinc-800 dark:text-white font-mono tracking-widest">
            TICK {tick ?? '--'}
          </span>
        </div>
      </div>

      {/* ── 3D Scene Container ───────────────────────────────────────── */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none" style={{ perspective: '1200px' }}>
        <motion.div
          style={{ width: 600, height: 600, transformStyle: 'preserve-3d', position: 'relative' }}
          animate={{ rotateX: 60, rotateZ: -45 }}
          transition={{ duration: 1.5, ease: "easeOut" }}
        >
          {/* Base glow / shadow */}
          <div className="absolute inset-10 bg-emerald-500/10 dark:bg-emerald-900/20 blur-3xl" style={{ transform: 'translateZ(-50px)' }} />

          {/* Ground Plane */}
          <div className="absolute inset-0 bg-zinc-200 dark:bg-[#0f1115] border border-black/5 dark:border-white/5" style={{ transformStyle: 'preserve-3d' }}>
            {/* Roads */}
            <div className="absolute bg-zinc-300 dark:bg-[#1c2128]" style={{ left: 240, top: 0, width: 120, height: 600 }} />
            <div className="absolute bg-zinc-300 dark:bg-[#1c2128]" style={{ left: 0, top: 240, width: 600, height: 120 }} />

            {/* Stop lines */}
            <div className="absolute bg-white/90 dark:bg-white/70" style={{ left: 240, top: 236, width: 120, height: 4 }} />
            <div className="absolute bg-white/90 dark:bg-white/70" style={{ left: 240, top: 360, width: 120, height: 4 }} />
            <div className="absolute bg-white/90 dark:bg-white/70" style={{ left: 236, top: 240, width: 4, height: 120 }} />
            <div className="absolute bg-white/90 dark:bg-white/70" style={{ left: 360, top: 240, width: 4, height: 120 }} />

            {/* Pedestrian Crossings (Zebra) */}
            <div className="absolute" style={{ left: 245, top: 215, width: 110, height: 16, backgroundImage: 'linear-gradient(to right, rgba(255,255,255,0.8) 50%, transparent 50%)', backgroundSize: '16px 100%', opacity: 0.5 }} />
            <div className="absolute" style={{ left: 245, top: 369, width: 110, height: 16, backgroundImage: 'linear-gradient(to right, rgba(255,255,255,0.8) 50%, transparent 50%)', backgroundSize: '16px 100%', opacity: 0.5 }} />
            <div className="absolute" style={{ left: 215, top: 245, width: 16, height: 110, backgroundImage: 'linear-gradient(to bottom, rgba(255,255,255,0.8) 50%, transparent 50%)', backgroundSize: '100% 16px', opacity: 0.5 }} />
            <div className="absolute" style={{ left: 369, top: 245, width: 16, height: 110, backgroundImage: 'linear-gradient(to bottom, rgba(255,255,255,0.8) 50%, transparent 50%)', backgroundSize: '100% 16px', opacity: 0.5 }} />

            {/* Center Intersection Box */}
            <div className="absolute" style={{ left: 240, top: 240, width: 120, height: 120, border: '2px dashed rgba(0,0,0,0.1)' }} />
            <div className="absolute dark:block hidden" style={{ left: 240, top: 240, width: 120, height: 120, border: '2px dashed rgba(255,255,255,0.1)' }} />

            {/* 3D Buildings */}
            <Box3D x={20} y={20} w={180} l={180} h={120} faceClass="bg-zinc-400 dark:bg-[#0b0f19]" topClass="bg-zinc-300 dark:bg-[#151b2b]" />
            <Box3D x={400} y={20} w={180} l={180} h={160} faceClass="bg-zinc-400 dark:bg-[#0b0f19]" topClass="bg-zinc-300 dark:bg-[#151b2b]" />
            <Box3D x={20} y={400} w={180} l={180} h={80} faceClass="bg-zinc-400 dark:bg-[#0b0f19]" topClass="bg-zinc-300 dark:bg-[#151b2b]" />
            <Box3D x={400} y={400} w={180} l={180} h={140} faceClass="bg-zinc-400 dark:bg-[#0b0f19]" topClass="bg-zinc-300 dark:bg-[#151b2b]" />

            {/* Traffic Signals */}
            <Signal3D x={230} y={230} state={signals.N} />
            <Signal3D x={370} y={370} state={signals.S} />
            <Signal3D x={370} y={230} state={signals.E} />
            <Signal3D x={230} y={370} state={signals.W} />

            {/* Floating Lane Labels */}
            <FloatingLabel x={270} y={160} text={`${q('N')} QUEUED`} color={colorForQ(q('N'))} />
            <FloatingLabel x={330} y={440} text={`${q('S')} QUEUED`} color={colorForQ(q('S'))} />
            <FloatingLabel x={440} y={270} text={`${q('E')} QUEUED`} color={colorForQ(q('E'))} />
            <FloatingLabel x={160} y={330} text={`${q('W')} QUEUED`} color={colorForQ(q('W'))} />

            {/* Queued Vehicles */}
            {['N', 'S', 'E', 'W'].map(dir => (
              <QueuedCars key={dir} dir={dir} q={q(dir)} isEmg={emg(dir)} />
            ))}

            {/* Moving Vehicles (only if green and running) */}
            {status === 'running' && ['N', 'S', 'E', 'W'].map(dir => (
              signals[dir] === 'green' ? (
                <React.Fragment key={`mov-${dir}`}>
                  <MovingCar dir={dir} delay={0} />
                  <MovingCar dir={dir} delay={0.75} />
                </React.Fragment>
              ) : null
            ))}
          </div>
        </motion.div>
      </div>

      {/* ── HUD Overlay Bottom ───────────────────────────────────────── */}
      <div className="absolute inset-x-0 bottom-0 p-6 flex flex-col items-center pointer-events-none z-10">
        <div className="bg-white/90 dark:bg-black/60 backdrop-blur-xl border border-black/10 dark:border-white/10 px-6 py-4 rounded-2xl shadow-xl dark:shadow-2xl w-[90%] max-w-lg flex flex-col gap-2">
          <div className="flex justify-between items-center">
            <span className="text-base font-black text-zinc-900 dark:text-white tracking-tight">
              {snapshot?.current_phase_name || 'Awaiting Simulation'}
            </span>
            {snapshot?.phase_duration_seconds !== undefined && (
              <span className="text-xs font-mono text-emerald-600 dark:text-emerald-400 font-bold bg-emerald-500/10 dark:bg-emerald-400/10 px-2 py-0.5 rounded">
                {snapshot.phase_duration_seconds}s
              </span>
            )}
          </div>
          {snapshot?.ai_decision_reason && (
            <p className="text-xs text-zinc-600 dark:text-zinc-400 font-mono border-l-2 border-emerald-500/50 pl-3 leading-relaxed mt-1">
              {snapshot.ai_decision_reason.replace(/[\u{1F600}-\u{1F6FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu, '')}
            </p>
          )}
          {snapshot?.rule_triggered && (
            <div className="self-start mt-2">
              <span className="bg-amber-500/10 dark:bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-500/30 px-2 py-1 rounded text-[10px] font-bold uppercase tracking-widest">
                Override: {snapshot.rule_triggered.replace(/_/g, ' ')}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  )
})

IntersectionCanvas.propTypes = {
  snapshot: PropTypes.object,
}

export default IntersectionCanvas
