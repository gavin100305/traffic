import { useCallback } from 'react'
import { useSimulationContext } from '@/context/SimulationContext'
import * as api from '@/lib/api'

/**
 * useSimulation hook
 * Reads from SimulationContext + wraps api.js calls.
 */
export function useSimulation() {
  const ctx = useSimulationContext()
  const {
    snapshot, stats, comparison, connected, status, log,
    isLoading, error,
    setLoading, setError, setStats, setComparison
  } = ctx

  /* ── Derived state ──────────────────────────────────── */
  const isRunning = status === 'running'
  const isPaused = status === 'paused'
  const isStopped = status === 'stopped'
  const currentPhaseName = snapshot?.current_phase_name
  const lanes = snapshot?.lanes || {}
  const mode = snapshot?.mode || 'normal'
  const algorithm = snapshot?.algorithm || 'greedy'
  const emergencyDirection = snapshot?.emergency_direction
  const pedestrianRequested = snapshot?.pedestrian_requested
  const ruleTriggered = snapshot?.rule_triggered
  const aiReason = snapshot?.ai_decision_reason

  /* ── Action helper ──────────────────────────────────── */
  const runAction = useCallback(async (apiFn, ...args) => {
    setLoading(true)
    const { data, error: err } = await apiFn(...args)
    if (err) {
      setError(err)
      return { data: null, error: err }
    }
    setLoading(false)
    return { data, error: null }
  }, [setLoading, setError])

  /* ── Actions ────────────────────────────────────────── */
  const start = useCallback(
    (m, a) => runAction(api.startSimulation, m, a),
    [runAction]
  )

  const stop = useCallback(async () => {
    const result = await runAction(api.stopSimulation)
    /* Fetch final stats after stopping */
    const statsResult = await api.getStats()
    if (statsResult.data) setStats(statsResult.data)
    const compResult = await api.getComparison()
    if (compResult.data) setComparison(compResult.data)
    return result
  }, [runAction, setStats, setComparison])

  const pause = useCallback(() => runAction(api.pauseSimulation), [runAction])
  const resume = useCallback(() => runAction(api.resumeSimulation), [runAction])

  const reset = useCallback(async () => {
    const result = await runAction(api.resetSimulation)
    ctx.reset()
    return result
  }, [runAction, ctx])

  const addVehiclesAction = useCallback(
    (direction, count) => runAction(api.addVehicles, direction, count),
    [runAction]
  )

  const triggerEmergencyAction = useCallback(
    (direction) => runAction(api.triggerEmergency, direction),
    [runAction]
  )

  const clearEmergencyAction = useCallback(
    () => runAction(api.clearEmergency),
    [runAction]
  )

  const requestPedestrianAction = useCallback(
    () => runAction(api.requestPedestrian),
    [runAction]
  )

  const changeMode = useCallback(
    (m) => runAction(api.setSimulationMode, m),
    [runAction]
  )

  const changeAlgorithm = useCallback(
    (a) => runAction(api.setSimulationAlgorithm, a),
    [runAction]
  )

  const fetchStats = useCallback(async () => {
    const result = await api.getStats()
    if (result.data) setStats(result.data)
  }, [setStats])

  const fetchComparison = useCallback(async () => {
    const result = await api.getComparison()
    if (result.data) setComparison(result.data)
  }, [setComparison])

  return {
    /* State */
    snapshot, stats, comparison, connected, status, log, isLoading, error,
    /* Derived */
    isRunning, isPaused, isStopped,
    currentPhaseName, lanes, mode, algorithm,
    emergencyDirection, pedestrianRequested, ruleTriggered, aiReason,
    /* Actions */
    start, stop, pause, resume, reset,
    addVehicles: addVehiclesAction,
    triggerEmergency: triggerEmergencyAction,
    clearEmergency: clearEmergencyAction,
    requestPedestrian: requestPedestrianAction,
    changeMode, changeAlgorithm,
    fetchStats, fetchComparison
  }
}

export default useSimulation
