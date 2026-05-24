import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs) {
  return twMerge(clsx(inputs))
}

/**
 * Format a number with commas
 */
export function formatNumber(num) {
  if (num == null) return '0'
  return Number(num).toLocaleString()
}

/**
 * Format seconds to readable string
 */
export function formatSeconds(seconds) {
  if (seconds == null) return '0s'
  return `${Number(seconds).toFixed(1)}s`
}

/**
 * Get direction full name from abbreviation
 */
export function directionName(dir) {
  const map = { N: 'North', S: 'South', E: 'East', W: 'West' }
  return map[dir] || dir
}

/**
 * Get phase display name
 */
export function phaseName(phaseId) {
  const map = {
    0: 'North-South Through',
    1: 'East-West Through',
    2: 'N-S Protected Left',
    3: 'Pedestrian Crossing'
  }
  return map[phaseId] || `Phase ${phaseId}`
}

/**
 * Clamp a number between min and max
 */
export function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max)
}
