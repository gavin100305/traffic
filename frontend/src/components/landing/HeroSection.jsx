import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { motion, useAnimationControls, AnimatePresence } from 'framer-motion'
import { AlertTriangle, Bot } from 'lucide-react'
import { cn } from '@/lib/utils'

const CAR_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#06b6d4']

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

const HeroIntersection3D = React.memo(({ signals, emergency, controls }) => {
  const { northControls, southControls, eastControls, westControls } = controls
  
  return (
    <motion.div 
      className="relative w-full aspect-square max-w-[550px] flex items-center justify-center"
      animate={{ y: [0, -15, 0] }}
      transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
    >
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none" style={{ perspective: '1200px' }}>
        <motion.div
          style={{ width: 550, height: 550, transformStyle: 'preserve-3d', position: 'relative' }}
          animate={{ rotateX: 60, rotateZ: -45, scale: 0.9 }}
          transition={{ duration: 1.5, ease: "easeOut" }}
        >
          {/* Base glow / shadow */}
          <div className="absolute inset-10 bg-emerald-500/10 dark:bg-emerald-900/20 blur-3xl" style={{ transform: 'translateZ(-50px)' }} />

          {/* Ground Plane */}
          <div className="absolute inset-0 bg-zinc-200 dark:bg-[#0f1115] border border-black/10 dark:border-white/10 rounded-3xl shadow-[0_40px_100px_rgba(0,0,0,0.15)] dark:shadow-[0_40px_100px_rgba(0,0,0,0.6)]" style={{ transformStyle: 'preserve-3d' }}>
            {/* Roads */}
            <div className="absolute bg-zinc-300 dark:bg-[#1c2128]" style={{ left: 215, top: 0, width: 120, height: 550 }} />
            <div className="absolute bg-zinc-300 dark:bg-[#1c2128]" style={{ left: 0, top: 215, width: 550, height: 120 }} />

            {/* Stop lines */}
            <div className="absolute bg-white/90 dark:bg-white/70" style={{ left: 215, top: 211, width: 120, height: 4 }} />
            <div className="absolute bg-white/90 dark:bg-white/70" style={{ left: 215, top: 335, width: 120, height: 4 }} />
            <div className="absolute bg-white/90 dark:bg-white/70" style={{ left: 211, top: 215, width: 4, height: 120 }} />
            <div className="absolute bg-white/90 dark:bg-white/70" style={{ left: 335, top: 215, width: 4, height: 120 }} />

            {/* Pedestrian Crossings */}
            <div className="absolute" style={{ left: 220, top: 190, width: 110, height: 16, backgroundImage: 'linear-gradient(to right, rgba(255,255,255,0.8) 50%, transparent 50%)', backgroundSize: '16px 100%', opacity: 0.5 }} />
            <div className="absolute" style={{ left: 220, top: 344, width: 110, height: 16, backgroundImage: 'linear-gradient(to right, rgba(255,255,255,0.8) 50%, transparent 50%)', backgroundSize: '16px 100%', opacity: 0.5 }} />
            <div className="absolute" style={{ left: 190, top: 220, width: 16, height: 110, backgroundImage: 'linear-gradient(to bottom, rgba(255,255,255,0.8) 50%, transparent 50%)', backgroundSize: '100% 16px', opacity: 0.5 }} />
            <div className="absolute" style={{ left: 344, top: 220, width: 16, height: 110, backgroundImage: 'linear-gradient(to bottom, rgba(255,255,255,0.8) 50%, transparent 50%)', backgroundSize: '100% 16px', opacity: 0.5 }} />

            {/* Center Intersection Box */}
            <div className="absolute" style={{ left: 215, top: 215, width: 120, height: 120, border: '2px dashed rgba(0,0,0,0.1)' }} />
            <div className="absolute dark:block hidden" style={{ left: 215, top: 215, width: 120, height: 120, border: '2px dashed rgba(255,255,255,0.1)' }} />

            {/* 3D Buildings */}
            <Box3D x={20} y={20} w={160} l={160} h={120} faceClass="bg-zinc-400 dark:bg-[#0b0f19]" topClass="bg-zinc-300 dark:bg-[#151b2b]" />
            <Box3D x={370} y={20} w={160} l={160} h={160} faceClass="bg-zinc-400 dark:bg-[#0b0f19]" topClass="bg-zinc-300 dark:bg-[#151b2b]" />
            <Box3D x={20} y={370} w={160} l={160} h={80} faceClass="bg-zinc-400 dark:bg-[#0b0f19]" topClass="bg-zinc-300 dark:bg-[#151b2b]" />
            <Box3D x={370} y={370} w={160} l={160} h={140} faceClass="bg-zinc-400 dark:bg-[#0b0f19]" topClass="bg-zinc-300 dark:bg-[#151b2b]" />

            {/* Traffic Signals */}
            <Signal3D x={205} y={205} state={signals.N} />
            <Signal3D x={345} y={345} state={signals.S} />
            <Signal3D x={345} y={205} state={signals.E} />
            <Signal3D x={205} y={345} state={signals.W} />

            {/* Cars */}
            {/* North Cars */}
            <motion.div style={{ transformStyle: 'preserve-3d' }} animate={northControls}>
              {emergency ? (
                <Box3D x={235} y={165} w={20} l={40} h={14} color="#ef4444">
                  <motion.div className="w-full h-full bg-white/50" animate={{ opacity: [1,0,1] }} transition={{ duration: 0.5, repeat: Infinity }} />
                </Box3D>
              ) : (
                <Box3D x={235} y={165} w={20} l={40} h={14} color={CAR_COLORS[0]} />
              )}
              <Box3D x={235} y={115} w={20} l={40} h={14} color={CAR_COLORS[1]} />
              <Box3D x={235} y={65} w={20} l={40} h={14} color={CAR_COLORS[2]} />
            </motion.div>

            {/* South Cars */}
            <motion.div style={{ transformStyle: 'preserve-3d' }} animate={southControls}>
              <Box3D x={295} y={345} w={20} l={40} h={14} color={CAR_COLORS[0]} />
              <Box3D x={295} y={395} w={20} l={40} h={14} color={CAR_COLORS[3]} />
              <Box3D x={295} y={445} w={20} l={40} h={14} color={CAR_COLORS[1]} />
            </motion.div>

            {/* East Cars */}
            <motion.div style={{ transformStyle: 'preserve-3d' }} animate={eastControls}>
              <Box3D x={345} y={235} w={40} l={20} h={14} color={CAR_COLORS[0]} />
              <Box3D x={395} y={235} w={40} l={20} h={14} color={CAR_COLORS[2]} />
            </motion.div>

            {/* West Cars */}
            <motion.div style={{ transformStyle: 'preserve-3d' }} animate={westControls}>
              <Box3D x={165} y={295} w={40} l={20} h={14} color={CAR_COLORS[1]} />
              <Box3D x={115} y={295} w={40} l={20} h={14} color={CAR_COLORS[0]} />
            </motion.div>
            
          </div>
        </motion.div>
      </div>
    </motion.div>
  )
})
HeroIntersection3D.displayName = 'HeroIntersection3D'

export default function HeroSection() {
  const [signals, setSignals] = useState({ N: 'red', S: 'red', E: 'red', W: 'red' })
  const [overlay, setOverlay] = useState(null)
  const [emergency, setEmergency] = useState(false)

  const northControls = useAnimationControls()
  const southControls = useAnimationControls()
  const eastControls = useAnimationControls()
  const westControls = useAnimationControls()

  useEffect(() => {
    northControls.set({ y: 0, opacity: 1 })
    southControls.set({ y: 0, opacity: 1 })
    eastControls.set({ x: 0, opacity: 1 })
    westControls.set({ x: 0, opacity: 1 })

    let stepIdx = 0
    const steps = [
      () => {
        setSignals({ N: 'red', S: 'red', E: 'red', W: 'red' })
        setOverlay(null)
        setEmergency(false)
        northControls.set({ y: 0, opacity: 1 })
        southControls.set({ y: 0, opacity: 1 })
        eastControls.set({ x: 0, opacity: 1 })
        westControls.set({ x: 0, opacity: 1 })
      },
      () => {
        setSignals({ N: 'green', S: 'green', E: 'red', W: 'red' })
        setOverlay({ text: 'AI: N–S Green selected (score: 8.5)', type: 'ai' })
        northControls.start({ y: [0, 50, 400], opacity: [1, 1, 0], transition: { duration: 1.4, ease: 'easeIn', times: [0, 0.15, 1] } })
          .then(() => northControls.set({ y: 0, opacity: 1 }))
        southControls.start({ y: [0, -50, -400], opacity: [1, 1, 0], transition: { duration: 1.4, ease: 'easeIn', times: [0, 0.15, 1] } })
          .then(() => southControls.set({ y: 0, opacity: 1 }))
      },
      () => {
        setSignals({ N: 'red', S: 'red', E: 'green', W: 'green' })
        setOverlay({ text: 'AI: E–W Green selected (score: 9.1)', type: 'ai' })
        eastControls.start({ x: [0, -50, -400], opacity: [1, 1, 0], transition: { duration: 1.4, ease: 'easeIn', times: [0, 0.15, 1] } })
          .then(() => eastControls.set({ x: 0, opacity: 1 }))
        westControls.start({ x: [0, 50, 400], opacity: [1, 1, 0], transition: { duration: 1.4, ease: 'easeIn', times: [0, 0.15, 1] } })
          .then(() => westControls.set({ x: 0, opacity: 1 }))
      },
      () => {
        setEmergency(true)
        setSignals({ N: 'green', S: 'red', E: 'red', W: 'red' })
        setOverlay({ text: 'Rule: Emergency override — North lane', type: 'emergency' })
        northControls.start({ y: [0, 50, 400], opacity: [1, 1, 0], transition: { duration: 1.0, ease: 'easeIn', times: [0, 0.15, 1] } })
          .then(() => { northControls.set({ y: 0, opacity: 1 }); setEmergency(false) })
      },
    ]

    const cycle = () => {
      steps[stepIdx % steps.length]()
      stepIdx++
    }
    cycle()
    const id = setInterval(cycle, 2800)
    return () => clearInterval(id)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <section id="hero" className="relative min-h-screen flex items-center overflow-hidden">
      {/* Background grid */}
      <div style={{
        position: 'absolute', inset: 0,
        backgroundImage: `linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)`,
        backgroundSize: '40px 40px',
        zIndex: 0,
      }}/>
      <div style={{
        position: 'absolute', inset: 0,
        background: 'radial-gradient(ellipse 80% 60% at 50% 0%, transparent 40%, var(--background) 100%)',
        zIndex: 1,
      }}/>

      <div className="container mx-auto px-6 py-24 relative z-10">
        <div className="grid lg:grid-cols-2 gap-16 items-center">

          {/* Left: text */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="space-y-8 order-2 lg:order-1"
          >
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"/>
              <span className="text-xs font-mono text-emerald-600 dark:text-emerald-400">AI-Powered System</span>
            </div>

            <h1 className="font-display text-5xl sm:text-6xl lg:text-7xl font-extrabold leading-[1.05] tracking-tight">
              Smart Traffic.{' '}
              <span className="relative">
                <span className="relative z-10 text-emerald-600 dark:text-emerald-400">Smarter</span>
                <span className="absolute bottom-1 left-0 w-full h-3 bg-emerald-500/20 -z-0 rounded"/>
              </span>{' '}
              Cities.
            </h1>

            <p className="text-lg text-muted-foreground max-w-lg leading-relaxed">
              An AI search algorithm + rule-based expert system that optimizes traffic signals in real time — reducing average wait time by up to 45%.
            </p>

            <div className="flex flex-wrap gap-4">
              <Link to="/dashboard" className="inline-flex items-center px-6 py-3 rounded-lg bg-primary text-primary-foreground font-medium hover:opacity-90 transition-opacity text-sm">
                Launch Dashboard
              </Link>
              <a href="#how-it-works" className="inline-flex items-center px-6 py-3 rounded-lg border border-border text-foreground font-medium hover:bg-secondary transition-colors text-sm">
                Learn How It Works
              </a>
            </div>

            <div className="flex items-center gap-8 pt-2">
              {[
                { val: '45%', desc: 'Wait reduction' },
                { val: '4-way', desc: 'Intersection' },
                { val: '1s', desc: 'Update interval' },
              ].map((s) => (
                <div key={s.val} className="text-center">
                  <div className="text-2xl font-display font-bold text-foreground">{s.val}</div>
                  <div className="text-xs text-muted-foreground mt-0.5">{s.desc}</div>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Right: 3D Isometric Intersection */}
          <motion.div
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.9, delay: 0.2 }}
            className="order-1 lg:order-2 relative flex flex-col items-center"
          >
            {/* Ambient glow */}
            <div style={{
              position: 'absolute', inset: '-40px',
              background: 'radial-gradient(ellipse at 50% 50%, rgba(16, 185, 129, 0.15) 0%, transparent 65%)',
              filter: 'blur(40px)',
              zIndex: -1,
            }}/>

            <HeroIntersection3D
              signals={signals}
              emergency={emergency}
              controls={{ northControls, southControls, eastControls, westControls }}
            />

            {/* Overlay text below card */}
            <div style={{ marginTop: 24, minHeight: 44, display: 'flex', justifyContent: 'center', width: '100%' }}>
              <AnimatePresence mode="wait">
                {overlay && (
                  <motion.div
                    key={overlay.text}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.3 }}
                    className={`px-4 py-2 rounded-lg text-sm font-mono border flex items-center gap-2 shadow-lg backdrop-blur-sm ${
                      overlay.type === 'emergency'
                        ? 'bg-red-500/10 border-red-500/20 text-red-600 dark:text-red-400'
                        : 'bg-zinc-100 dark:bg-zinc-900/80 border-black/5 dark:border-white/10 text-zinc-700 dark:text-zinc-300'
                    }`}
                  >
                    {overlay.type === 'emergency'
                      ? <AlertTriangle size={13} className="text-red-600 dark:text-red-400 shrink-0"/>
                      : <Bot size={13} className="text-emerald-600 dark:text-emerald-400 shrink-0"/>
                    }
                    {overlay.text}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
