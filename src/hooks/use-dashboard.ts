import { useCallback, useEffect, useRef, useState } from "react"
import { fetchDashboard, RateLimitError } from "@/lib/github"
import { buildMockData } from "@/lib/mock"
import type { DashboardData } from "@/lib/types"
import { useSettings } from "./use-settings"

interface DashboardState {
  data: DashboardData | null
  loading: boolean
  error: string | null
  lastUpdated: Date | null
  refetch: () => void
}

export function useDashboard(): DashboardState {
  const { username, token, autoRefresh, refreshInterval } = useSettings()
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)
  const [nonce, setNonce] = useState(0)
  const requestId = useRef(0)

  const refetch = useCallback(() => setNonce((n) => n + 1), [])

  useEffect(() => {
    const id = ++requestId.current
    let cancelled = false
    setLoading(true)
    setError(null)

    const run = async () => {
      const target = username.trim() || "octodev"
      try {
        const result = await fetchDashboard(target, token.trim() || undefined)
        if (cancelled || id !== requestId.current) return
        setData(result)
        setLastUpdated(new Date())
      } catch (err) {
        if (cancelled || id !== requestId.current) return
        const demo = buildMockData(target)
        if (err instanceof RateLimitError) {
          setData({ ...demo, rateLimited: true })
          setError("GitHub rate limit reached — add a token in Settings. Showing demo data.")
        } else {
          setData({ ...demo, isDemo: true })
          setError(
            err instanceof Error
              ? `${err.message}. Showing demo data.`
              : "Could not reach GitHub. Showing demo data.",
          )
        }
        setLastUpdated(new Date())
      } finally {
        if (!cancelled && id === requestId.current) setLoading(false)
      }
    }

    run()
    return () => {
      cancelled = true
    }
  }, [username, token, nonce])

  useEffect(() => {
    if (!autoRefresh) return
    const ms = Math.max(15, refreshInterval) * 1000
    const timer = window.setInterval(() => setNonce((n) => n + 1), ms)
    return () => window.clearInterval(timer)
  }, [autoRefresh, refreshInterval])

  return { data, loading, error, lastUpdated, refetch }
}
