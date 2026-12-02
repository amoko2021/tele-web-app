import { useEffect, useRef } from 'react'
import { BASE_URL } from '../services/api/axios.config'

const INITIAL_RECONNECT_DELAY = 2000
const MAX_RECONNECT_DELAY = 30000

/**
 * Derive the backend WebSocket URL for `/ws/events` from `BASE_URL`.
 * Uses `wss://` for `https://` (production) and `ws://` for `http://` (local dev).
 */
export const getEventSocketUrl = () => {
  const normalizedBase = BASE_URL.replace(/\/+$/, '')

  if (normalizedBase.startsWith('https://')) {
    return `${normalizedBase.replace(/^https:\/\//, 'wss://')}/ws/events`
  }

  if (normalizedBase.startsWith('http://')) {
    return `${normalizedBase.replace(/^http:\/\//, 'ws://')}/ws/events`
  }

  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
  return `${protocol}//${window.location.host}/ws/events`
}

/**
 * Subscribe to backend WebSocket events (`/ws/events`) with automatic reconnect.
 */
export function useEventSocket({ userId, onOpenPredictDialog, enabled = true }) {
  const userIdRef = useRef(userId)
  const onOpenPredictDialogRef = useRef(onOpenPredictDialog)

  useEffect(() => {
    userIdRef.current = userId
  }, [userId])

  useEffect(() => {
    onOpenPredictDialogRef.current = onOpenPredictDialog
  }, [onOpenPredictDialog])

  useEffect(() => {
    if (!enabled || !userId) return

    let ws = null
    let reconnectTimer = null
    let reconnectDelay = INITIAL_RECONNECT_DELAY
    let shouldReconnect = true

    const connect = () => {
      if (!shouldReconnect) return

      const socketUrl = getEventSocketUrl()
      ws = new WebSocket(socketUrl)

      ws.onopen = () => {
        reconnectDelay = INITIAL_RECONNECT_DELAY
      }

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data)
          if (
            data?.type === 'open_predict_dialog' &&
            userIdRef.current != null &&
            Number(data.user_id) === Number(userIdRef.current)
          ) {
            onOpenPredictDialogRef.current?.(data)
          }
        } catch (err) {
          console.warn('Failed to parse WebSocket event:', err)
        }
      }

      ws.onerror = (err) => {
        console.warn('WebSocket error:', err)
      }

      ws.onclose = () => {
        if (!shouldReconnect) return
        reconnectTimer = setTimeout(() => {
          reconnectDelay = Math.min(reconnectDelay * 2, MAX_RECONNECT_DELAY)
          connect()
        }, reconnectDelay)
      }
    }

    connect()

    return () => {
      shouldReconnect = false
      if (reconnectTimer) {
        clearTimeout(reconnectTimer)
      }
      if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) {
        ws.close()
      }
    }
  }, [enabled, userId])
}
