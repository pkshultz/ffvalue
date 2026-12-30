import { useCallback, useEffect, useState } from 'react'

// Runs an async loader, and again whenever deps change or reload() is called.
export function useLoad<T>(load: () => Promise<T>, deps: unknown[]) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [tick, setTick] = useState(0)
  useEffect(() => {
    let current = true
    load().then(
      d => { if (current) { setData(d); setError(null) } },
      e => { if (current) setError(friendly(e)) },
    )
    return () => { current = false }
    // The caller lists what the loader depends on.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick])
  return { data, error, reload: useCallback(() => setTick(t => t + 1), []) }
}

// Unwraps a Supabase response, throwing on error so useLoad can handle it.
export function must<T>(res: { data: T; error: { message: string; code?: string } | null }): NonNullable<T> {
  if (res.error) throw res.error
  return res.data as NonNullable<T>
}

export function friendly(e: unknown): string {
  const { message = String(e), code } = (e ?? {}) as { message?: string; code?: string }
  if (/failed to fetch|networkerror|load failed/i.test(message)) return 'Can’t reach the database. If you’re running this locally, start it with “npm run db:start”, then reload.'
  if (code === '23503') return 'That card still has activity logged on it. Delete or move that activity first.'
  if (code === '23505') return 'That handle is taken. Try another.'
  if (code === '23514') return 'One of those values is outside the allowed range. Check the amounts and airport codes.'
  return message
}
