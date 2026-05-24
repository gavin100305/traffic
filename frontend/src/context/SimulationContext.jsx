import { createContext, useContext, useReducer, useCallback } from 'react'

const SimulationContext = createContext(undefined)

const initialState = {
  connected: false,
  status: 'stopped',
  snapshot: null,
  stats: null,
  comparison: null,
  log: [],
  isLoading: false,
  error: null
}

function simulationReducer(state, action) {
  switch (action.type) {
    case 'SET_CONNECTED':
      return { ...state, connected: action.payload }

    case 'SET_SNAPSHOT': {
      const snapshot = action.payload
      const newLog = [...state.log]

      /* Prepend new AI decision to log if different from last entry */
      if (
        snapshot.ai_decision_reason &&
        snapshot.ai_decision_reason !== newLog[0]?.reason
      ) {
        newLog.unshift({
          reason: snapshot.ai_decision_reason,
          rule: snapshot.rule_triggered,
          tick: snapshot.tick,
          phase: snapshot.current_phase_name,
          timestamp: Date.now()
        })
        /* Cap at 20 entries */
        if (newLog.length > 20) newLog.length = 20
      }

      return {
        ...state,
        snapshot,
        status: snapshot.status || state.status,
        log: newLog,
        error: null
      }
    }

    case 'SET_STATS':
      return { ...state, stats: action.payload }

    case 'SET_COMPARISON':
      return { ...state, comparison: action.payload }

    case 'ADD_LOG_ENTRY': {
      const newLog = [action.payload, ...state.log]
      if (newLog.length > 20) newLog.length = 20
      return { ...state, log: newLog }
    }

    case 'SET_LOADING':
      return { ...state, isLoading: action.payload }

    case 'SET_ERROR':
      return { ...state, error: action.payload, isLoading: false }

    case 'RESET':
      return { ...initialState, connected: state.connected }

    default:
      return state
  }
}

export function SimulationProvider({ children }) {
  const [state, dispatch] = useReducer(simulationReducer, initialState)

  const setConnected = useCallback((val) =>
    dispatch({ type: 'SET_CONNECTED', payload: val }), [])

  const setSnapshot = useCallback((snapshot) =>
    dispatch({ type: 'SET_SNAPSHOT', payload: snapshot }), [])

  const setStats = useCallback((stats) =>
    dispatch({ type: 'SET_STATS', payload: stats }), [])

  const setComparison = useCallback((comparison) =>
    dispatch({ type: 'SET_COMPARISON', payload: comparison }), [])

  const setLoading = useCallback((val) =>
    dispatch({ type: 'SET_LOADING', payload: val }), [])

  const setError = useCallback((err) =>
    dispatch({ type: 'SET_ERROR', payload: err }), [])

  const reset = useCallback(() =>
    dispatch({ type: 'RESET' }), [])

  return (
    <SimulationContext.Provider
      value={{
        ...state,
        dispatch,
        setConnected,
        setSnapshot,
        setStats,
        setComparison,
        setLoading,
        setError,
        reset
      }}
    >
      {children}
    </SimulationContext.Provider>
  )
}

export function useSimulationContext() {
  const context = useContext(SimulationContext)
  if (context === undefined) {
    throw new Error('useSimulationContext must be used within a SimulationProvider')
  }
  return context
}

export default SimulationContext
