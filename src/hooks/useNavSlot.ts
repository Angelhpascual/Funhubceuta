'use client'

import { useState, useEffect, useCallback } from 'react'

export type NavSlotState = {
  liveActive: boolean
  slotHref: '/live' | '/merchan' | '/mercado'
  slotLabel: 'Live' | 'Tienda' | 'Mercado'
  slotMode: 'live' | 'tienda' | 'mercado'
}

type CachedState = { liveActive: boolean; tiendaActive: boolean }

const CACHE_KEY = 'nav_slot_state'
const CACHE_TTL = 60_000
const NAV_SLOT_CHANGED = 'nav-slot-changed'

let memCache: { value: CachedState; ts: number } | null = null

function readCache(): CachedState | null {
  try {
    const raw = sessionStorage.getItem(CACHE_KEY)
    if (!raw) return null
    const { value, ts } = JSON.parse(raw)
    if (Date.now() - ts > CACHE_TTL) return null
    return value as CachedState
  } catch {
    return null
  }
}

function writeCache(value: CachedState) {
  try {
    sessionStorage.setItem(CACHE_KEY, JSON.stringify({ value, ts: Date.now() }))
  } catch {
    /* ignore */
  }
}

function resolve(s: CachedState): NavSlotState {
  const slotMode: 'live' | 'tienda' | 'mercado' = s.liveActive
    ? 'live'
    : s.tiendaActive
      ? 'tienda'
      : 'mercado'
  return {
    liveActive: s.liveActive,
    slotHref: slotMode === 'live' ? '/live' : slotMode === 'tienda' ? '/merchan' : '/mercado',
    slotLabel: slotMode === 'live' ? 'Live' : slotMode === 'tienda' ? 'Tienda' : 'Mercado',
    slotMode,
  }
}

const DEFAULT = resolve({ liveActive: false, tiendaActive: false })

let inFlight: Promise<CachedState | null> | null = null

async function requestNavSlot(url: string): Promise<CachedState | null> {
  try {
    const res = await fetch(url)
    if (!res.ok) return null
    const data = await res.json()
    return { liveActive: data.liveActive === true, tiendaActive: data.mercadoActive === false }
  } catch {
    return null
  }
}

/**
 * Several components use this hook at once, so simultaneous calls share one
 * request. `fresh` skips the edge cache, for right after an admin change.
 * Returns null when the state could not be read.
 */
export function loadNavSlot(fresh = false): Promise<CachedState | null> {
  if (inFlight && !fresh) return inFlight
  const request = requestNavSlot(fresh ? `/api/nav-slot?t=${Date.now()}` : '/api/nav-slot').finally(
    () => {
      if (inFlight === request) inFlight = null
    }
  )
  inFlight = request
  return request
}

export function useNavSlot(): NavSlotState {
  const [navState, setNavState] = useState<NavSlotState>(DEFAULT)

  const refresh = useCallback(async (fresh = false) => {
    const state = await loadNavSlot(fresh)
    if (!state) return // keep what is on screen rather than hiding a live match
    memCache = { value: state, ts: Date.now() }
    writeCache(state)
    setNavState(resolve(state))
  }, [])

  useEffect(() => {
    // Carga inicial: caché en memoria → sessionStorage → fetch
    if (memCache && Date.now() - memCache.ts < CACHE_TTL) {
      setNavState(resolve(memCache.value))
    } else {
      const cached = readCache()
      if (cached) {
        memCache = { value: cached, ts: Date.now() }
        setNavState(resolve(cached))
      } else {
        refresh()
      }
    }

    // Escuchar cambios desde admin (toggle o live)
    const handler = () => refresh(true)
    window.addEventListener(NAV_SLOT_CHANGED, handler)
    // The installed app stays open in the background: check again on return, or
    // someone who opened it before kickoff would never see the Live tab.
    const onVisible = () => {
      if (
        document.visibilityState === 'visible' &&
        (!memCache || Date.now() - memCache.ts >= CACHE_TTL)
      )
        refresh()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      window.removeEventListener(NAV_SLOT_CHANGED, handler)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [refresh])

  return navState
}

/** Llamar desde admin al cambiar toggle o live — limpia caché y notifica al hook */
export function invalidateNavSlotCache() {
  memCache = null
  try {
    sessionStorage.removeItem(CACHE_KEY)
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new Event(NAV_SLOT_CHANGED))
}
