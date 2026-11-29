import { useMemo } from 'react'
import { useStore } from '../context/StoreContext.jsx'
import { todayISO } from '../lib/dates.js'

/** Common derived data for app pages. */
export function useBusiness() {
  const { data, actions } = useStore()
  const tz = data?.business?.timezone || 'America/New_York'
  const today = todayISO(tz)

  const clientsById = useMemo(() => {
    const map = {}
    for (const c of data?.clients ?? []) map[c.id] = c
    return map
  }, [data?.clients])

  const activeClients = useMemo(
    () => (data?.clients ?? []).filter((c) => !c.deletedAt).sort((a, b) => a.fullName.localeCompare(b.fullName)),
    [data?.clients],
  )

  return { data, actions, tz, today, clientsById, activeClients }
}
