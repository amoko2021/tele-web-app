import { useState, useEffect, useCallback, useRef } from 'react'
import lotteryApi from '../services/api/lotteryApi'

const getWsUrl = () => {
  const baseUrl = import.meta.env.VITE_API_URL || 'https://betestminiapp-production-9a0b.up.railway.app'
  if (baseUrl.startsWith('https://')) {
    return baseUrl.replace('https://', 'wss://') + '/tournaments/ws/tournaments'
  }
  return baseUrl.replace('http://', 'ws://') + '/tournaments/ws/tournaments'
}

/**
 * Hook to manage hourly tournament state and countdown
 */
const calculateInitialStatus = () => {
  const now = new Date()
  const target = new Date(now)
  target.setMinutes(45, 0, 0)
  target.setSeconds(0, 0)
  
  const currentMinutes = now.getMinutes()
  const localIsResultPhase = currentMinutes >= 45
  
  if (currentMinutes >= 45) {
    target.setHours(target.getHours() + 1)
  }
  
  const targetTime = target.getTime()
  const diff = targetTime - now.getTime()
  
  return {
    minutesRemaining: localIsResultPhase ? 0 : Math.floor((diff / 1000 / 60) % 60),
    secondsRemaining: localIsResultPhase ? 0 : Math.floor((diff / 1000) % 60),
    isResultPhase: localIsResultPhase,
    targetTime: targetTime,
    id: null,
    fullResult: null,
    myPredictions: null,
    totalFree: 0,
    totalTicket: 0,
    loading: true,
    error: null,
  }
}

/**
 * Hook to manage hourly tournament state and countdown
 */
export const useTournament = () => {
  const [status, setStatus] = useState(calculateInitialStatus)
  const lastWsUpdateTime = useRef(0)

  const fetchStatus = useCallback(async () => {
    try {
      const [tournamentRes, totalRes] = await Promise.all([
        lotteryApi.getTournamentStatus(),
        lotteryApi.getTotalPredictions(),
      ])

      if (tournamentRes && tournamentRes.data) {
        const { id, is_result_phase, full_result, my_predictions, total_predictions } = tournamentRes.data
        
        // Calculate target end time locally based on the current hour
        const now = new Date()
        const target = new Date(now)
        target.setMinutes(45, 0, 0)
        target.setSeconds(0, 0)
        
        const currentMinutes = now.getMinutes()
        const localIsResultPhase = currentMinutes >= 45
        
        if (currentMinutes >= 45) {
          target.setHours(target.getHours() + 1)
        }
        
        const targetTime = target.getTime()
        const diff = targetTime - now.getTime()
        
        const initialMinutes = (is_result_phase || localIsResultPhase) ? 0 : Math.floor((diff / 1000 / 60) % 60)
        const initialSeconds = (is_result_phase || localIsResultPhase) ? 0 : Math.floor((diff / 1000) % 60)
        
        setStatus((prev) => {
          // If we recently got a WebSocket update (within last 5s), 
          // and this REST call doesn't have the result, don't overwrite.
          const isRecentWsUpdate = Date.now() - lastWsUpdateTime.current < 5000;
          const shouldKeepOldResult = prev.id === id && prev.fullResult && !full_result && (isRecentWsUpdate || true);
          
          return {
            ...prev,
            minutesRemaining: initialMinutes,
            secondsRemaining: initialSeconds,
            targetTime: targetTime,
            isResultPhase: is_result_phase || localIsResultPhase,
            id: id,
            fullResult: shouldKeepOldResult ? prev.fullResult : full_result,
            myPredictions: my_predictions,
            totalFree: total_predictions || 0,
            loading: false,
          };
        })
      }

      if (totalRes && totalRes.data) {
        setStatus((prev) => ({
          ...prev,
          totalFree: totalRes.data.total_free || 0,
          totalTicket: totalRes.data.total_ticket || 0,
        }))
      }
    } catch (err) {
      console.error('Failed to fetch tournament status:', err)
      setStatus((prev) => ({ ...prev, error: err, loading: false }))
    }
  }, [])

  useEffect(() => {
    fetchStatus()
    const statusInterval = setInterval(fetchStatus, 60000)
    return () => clearInterval(statusInterval)
  }, [fetchStatus])

  // WebSocket for real-time tournament updates
  useEffect(() => {
    let ws = null
    let reconnectTimeout = null

    const connectWs = () => {
      ws = new WebSocket(getWsUrl())
      
      ws.onopen = () => {
        console.log('Connected to tournament WebSocket')
      }
      
      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data)
          if (data.type === 'tournament_closed') {
            lastWsUpdateTime.current = Date.now()
            setStatus(prev => ({
              ...prev,
              id: data.tournament_id,
              fullResult: data.full_result,
              isResultPhase: true,
              minutesRemaining: 0,
              secondsRemaining: 0
            }))
            // Delay REST fetch slightly to let server state settle
            setTimeout(fetchStatus, 1000)
          }
        } catch (err) {
          console.error('Failed to parse WebSocket message:', err)
        }
      }
      
      ws.onclose = () => {
        console.log('Tournament WebSocket closed, reconnecting...')
        reconnectTimeout = setTimeout(connectWs, 3000)
      }
      
      ws.onerror = (err) => {
        console.error('Tournament WebSocket error:', err)
        ws.close()
      }
    }
    
    connectWs()
    
    return () => {
      if (reconnectTimeout) clearTimeout(reconnectTimeout)
      if (ws) {
        ws.onclose = null
        ws.close()
      }
    }
  }, [fetchStatus])

  // Local countdown for seconds
  useEffect(() => {
    if (status.isResultPhase || !status.targetTime) return

    let isRefreshing = false
    const timer = setInterval(() => {
      const now = Date.now()
      const diff = status.targetTime - now

      if (diff > 0) {
        setStatus((prev) => ({
          ...prev,
          minutesRemaining: Math.floor((diff / 1000 / 60) % 60),
          secondsRemaining: Math.floor((diff / 1000) % 60),
        }))
      } else if (!isRefreshing) {
        isRefreshing = true
        fetchStatus().finally(() => {
          isRefreshing = false
        })
      }
    }, 1000)

    return () => clearInterval(timer)
  }, [status.isResultPhase, status.targetTime, fetchStatus])

  // Fast polling during result phase when results are missing
  const hasFullResult = !!status.fullResult;
  useEffect(() => {
    if (status.isResultPhase && !hasFullResult && !status.loading) {
      const fastInterval = setInterval(fetchStatus, 10000) // Poll every 10s
      return () => clearInterval(fastInterval)
    }
  }, [status.isResultPhase, hasFullResult, status.loading, fetchStatus])

  return {
    ...status,
    refresh: fetchStatus,
  }
}
