import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000',
  headers: { 'Content-Type': 'application/json' },
  timeout: 10000
})

/**
 * Wraps an axios call — always returns { data, error }
 * Never throws.
 */
async function safeRequest(requestFn) {
  try {
    const response = await requestFn()
    return { data: response.data, error: null }
  } catch (err) {
    const message =
      err.response?.data?.message ||
      err.response?.data?.detail ||
      err.message ||
      'Network error'
    return { data: null, error: message }
  }
}

/* ── Simulation ─────────────────────────────────────────── */

export const startSimulation = async (mode, algorithm) =>
  safeRequest(() => api.post('/simulation/start', { mode, algorithm }))

export const stopSimulation = async () =>
  safeRequest(() => api.post('/simulation/stop'))

export const pauseSimulation = async () =>
  safeRequest(() => api.post('/simulation/pause'))

export const resumeSimulation = async () =>
  safeRequest(() => api.post('/simulation/resume'))

export const resetSimulation = async () =>
  safeRequest(() => api.post('/simulation/reset'))

export const getSimulationStatus = async () =>
  safeRequest(() => api.get('/simulation/status'))

export const setSimulationMode = async (mode) =>
  safeRequest(() => api.put('/simulation/mode', { mode }))

export const setSimulationAlgorithm = async (algorithm) =>
  safeRequest(() => api.put('/simulation/algorithm', { algorithm }))

/* ── Control ────────────────────────────────────────────── */

export const addVehicles = async (direction, count) =>
  safeRequest(() => api.post('/control/vehicles', { direction, count }))

export const triggerEmergency = async (direction) =>
  safeRequest(() => api.post('/control/emergency', { direction }))

export const clearEmergency = async () =>
  safeRequest(() => api.delete('/control/emergency'))

export const requestPedestrian = async () =>
  safeRequest(() => api.post('/control/pedestrian'))

export const overridePhase = async (phase_id, reason) =>
  safeRequest(() => api.post('/control/phase-override', { phase_id, reason }))

/* ── Analytics ──────────────────────────────────────────── */

export const getStats = async () =>
  safeRequest(() => api.get('/analytics/stats'))

export const getComparison = async () =>
  safeRequest(() => api.get('/analytics/comparison'))

export const getHistory = async () =>
  safeRequest(() => api.get('/analytics/history'))

export const getPhaseDistribution = async () =>
  safeRequest(() => api.get('/analytics/phase-distribution'))

export const getLaneStats = async () =>
  safeRequest(() => api.get('/analytics/lane-stats'))

/* ── Health & Intersection ──────────────────────────────── */

export const getHealth = async () =>
  safeRequest(() => api.get('/health'))

export const getPhases = async () =>
  safeRequest(() => api.get('/intersection/phases'))

export default api
