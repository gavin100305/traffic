import { useState, useEffect, useRef } from 'react'
import { cn } from '@/lib/utils'

/**
 * AnimatedCounter — animates a number from 0 (or previous) to target.
 *
 * @param {number} value - Target value
 * @param {string} suffix - e.g. '%', 's'
 * @param {number} duration - animation ms (default 1500)
 * @param {number} decimals - decimal places (default 0)
 * @param {boolean} trigger - starts animation when true
 * @param {string} className
 */
export default function AnimatedCounter({
  value = 0,
  suffix = '',
  duration = 1500,
  decimals = 0,
  trigger = true,
  className
}) {
  const [display, setDisplay] = useState(0)
  const frameRef = useRef(null)
  const startRef = useRef(null)
  const prevValueRef = useRef(0)

  useEffect(() => {
    if (!trigger) return

    const from = prevValueRef.current
    const to = Number(value) || 0

    if (from === to) {
      setDisplay(to)
      return
    }

    startRef.current = performance.now()

    const animate = (now) => {
      const elapsed = now - startRef.current
      const progress = Math.min(elapsed / duration, 1)

      /* Ease-out cubic */
      const eased = 1 - Math.pow(1 - progress, 3)
      const current = from + (to - from) * eased

      setDisplay(current)

      if (progress < 1) {
        frameRef.current = requestAnimationFrame(animate)
      } else {
        setDisplay(to)
        prevValueRef.current = to
      }
    }

    frameRef.current = requestAnimationFrame(animate)

    return () => {
      if (frameRef.current) cancelAnimationFrame(frameRef.current)
    }
  }, [value, duration, trigger])

  return (
    <span className={cn('tabular-nums font-display font-bold', className)}>
      {decimals > 0 ? display.toFixed(decimals) : Math.round(display)}
      {suffix}
    </span>
  )
}
