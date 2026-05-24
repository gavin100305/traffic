import { useRef, useEffect, useState, useCallback } from 'react'

/**
 * useWebSocket – robust reconnecting WebSocket hook.
 * Returns: { status, send, connect, disconnect }
 */
export function useWebSocket(url, options = {}) {
  const {
    onOpen,
    onMessage,
    onClose,
    onError,
    reconnectInterval = 3000,
    autoConnect = true,
  } = options

  const [status, setStatus] = useState('idle')
  const wsRef               = useRef(null)
  const reconnectTimer      = useRef(null)
  const mountedRef          = useRef(true)
  const cbRef               = useRef({ onOpen, onMessage, onClose, onError })
  cbRef.current = { onOpen, onMessage, onClose, onError }

  const clearReconnect = () => {
    if (reconnectTimer.current) {
      clearTimeout(reconnectTimer.current)
      reconnectTimer.current = null
    }
  }

  const connect = useCallback(() => {
    if (!mountedRef.current) return
    // Close any existing socket cleanly before re-connecting
    if (wsRef.current && wsRef.current.readyState !== WebSocket.CLOSED) {
      wsRef.current.onclose = null
      wsRef.current.close()
    }
    clearReconnect()
    setStatus('connecting')

    try {
      const ws = new WebSocket(url)
      wsRef.current = ws

      ws.onopen = () => {
        if (!mountedRef.current) return
        setStatus('open')
        cbRef.current.onOpen?.()
      }

      ws.onmessage = (evt) => {
        if (!mountedRef.current) return
        try {
          cbRef.current.onMessage?.(JSON.parse(evt.data))
        } catch { /* ignore parse errors */ }
      }

      ws.onclose = () => {
        if (!mountedRef.current) return
        setStatus('closed')
        cbRef.current.onClose?.()
        // Auto-reconnect
        reconnectTimer.current = setTimeout(() => {
          if (mountedRef.current) connect()
        }, reconnectInterval)
      }

      ws.onerror = () => {
        if (!mountedRef.current) return
        setStatus('error')
        cbRef.current.onError?.()
        ws.close()  // triggers onclose → reconnect
      }
    } catch {
      setStatus('error')
    }
  }, [url, reconnectInterval]) // eslint-disable-line react-hooks/exhaustive-deps

  const disconnect = useCallback(() => {
    clearReconnect()
    if (wsRef.current) {
      wsRef.current.onclose = null  // prevent reconnect loop
      wsRef.current.close()
      wsRef.current = null
    }
    if (mountedRef.current) setStatus('idle')
  }, [])

  useEffect(() => {
    mountedRef.current = true
    if (autoConnect) connect()
    return () => {
      mountedRef.current = false
      clearReconnect()
      if (wsRef.current) {
        wsRef.current.onclose = null
        wsRef.current.close()
      }
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const send = useCallback((data) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(typeof data === 'string' ? data : JSON.stringify(data))
    }
  }, [])

  return { status, send, connect, disconnect }
}

export default useWebSocket
