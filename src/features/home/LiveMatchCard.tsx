'use client'

import { useEffect, useRef, useState } from 'react'
import { LiveMatch } from '@/domain/match/LiveMatch'
import type { ScrapedMatch } from '@/domain/match/ScrapedMatch'
import { MatchBoard } from '@/components/ui/MatchBoard'
import { NextMatchBanner } from '@/components/ui/NextMatchBanner'
import { useNavSlot } from '@/hooks/useNavSlot'

const POLL_INTERVAL_LIVE = 60_000
const POLL_INTERVAL_PRE = 120_000

function GoalFlash({ show }: { show: boolean }) {
  if (!show) return null
  return (
    <div className="pointer-events-none absolute inset-0 z-[2] rounded-[14px] bg-ceuta-red/25 animate-[goalFlash_1.2s_ease-out_forwards]">
      <style>{`@keyframes goalFlash { 0%{opacity:1} 100%{opacity:0} }`}</style>
    </div>
  )
}

function MatchCardShell({ children, relative }: { children: React.ReactNode; relative?: boolean }) {
  return (
    <div
      className={`mx-3 overflow-hidden rounded-[14px] bg-ceuta-black px-[18px] pb-[18px] pt-5 text-white ${relative ? 'relative' : ''}`}
    >
      {/* diagonal stripes */}
      <div className="pointer-events-none absolute bottom-0 right-0 top-0 w-[110px] [background:repeating-linear-gradient(-45deg,_transparent_0_7px,_rgba(255,255,255,0.04)_7px_14px)]" />
      {children}
    </div>
  )
}

function Competition() {
  return (
    <div className="flex items-center gap-2">
      <span className="inline-block size-[6px] rounded-full bg-ceuta-red" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/liga-hypermotion-white.webp"
        alt="Liga Hypermotion"
        className="h-[12px] w-auto opacity-70"
      />
    </div>
  )
}

export function LiveMatchCard() {
  const [match, setMatch] = useState<LiveMatch | null>(null)
  const [nextMatch, setNextMatch] = useState<ScrapedMatch | null>(null)
  const [goalFlash, setGoalFlash] = useState(false)

  const prevScoreRef = useRef<string>('')
  const matchStateRef = useRef<string | undefined>(undefined)
  const { liveActive } = useNavSlot()

  const fetchLive = async () => {
    const res = await fetch('/api/live', { cache: 'no-store' })
    if (!res.ok) return
    const data = await res.json()
    const m: LiveMatch | null = data.match
    if (m) {
      const scoreKey = `${m.homeScore}-${m.awayScore}`
      if (prevScoreRef.current && prevScoreRef.current !== scoreKey) {
        setGoalFlash(true)
        setTimeout(() => setGoalFlash(false), 1500)
      }
      prevScoreRef.current = scoreKey
    }
    setMatch(m)
  }

  // Fetch next match once on mount
  useEffect(() => {
    fetch('/api/matches/next')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.match) setNextMatch(d.match)
      })
      .catch(() => {})
  }, [])

  // Solo hacer polling si el admin ha activado el live — evita llamadas innecesarias a ESPN
  useEffect(() => {
    if (!liveActive) return

    const isFirstMount = matchStateRef.current === undefined
    matchStateRef.current = match?.state

    if (isFirstMount) fetchLive()

    const interval = setInterval(
      fetchLive,
      match?.state === 'in' ? POLL_INTERVAL_LIVE : POLL_INTERVAL_PRE
    )
    return () => clearInterval(interval)
  }, [match?.state, liveActive])

  // No ESPN data — show next match from DB
  if (!match) {
    if (!nextMatch)
      return (
        <MatchCardShell>
          <Competition />
          <div className="relative z-[1] mt-5 grid grid-cols-[1fr_auto_1fr] items-center gap-2.5">
            <div className="flex flex-col items-center gap-2">
              <div className="size-[52px] animate-pulse rounded-full bg-white/10" />
              <div className="h-3 w-16 animate-pulse rounded bg-white/10" />
            </div>
            <div className="text-center">
              <div className="font-display text-[12px] font-black tracking-[0.16em] text-ceuta-muted">
                VS
              </div>
              <div className="mt-2 h-6 w-14 animate-pulse rounded bg-white/10 mx-auto" />
            </div>
            <div className="flex flex-col items-center gap-2">
              <div className="size-[52px] animate-pulse rounded-full bg-white/10" />
              <div className="h-3 w-16 animate-pulse rounded bg-white/10" />
            </div>
          </div>
        </MatchCardShell>
      )
    return (
      <div className="mx-3">
        <NextMatchBanner
          match={{
            homeTeam: nextMatch.homeTeam,
            awayTeam: nextMatch.awayTeam,
            date: nextMatch.date,
            time: nextMatch.time ?? null,
            isHome: nextMatch.isHome,
            ticketsUrl: nextMatch.ticketsUrl,
          }}
        />
      </div>
    )
  }

  return (
    <div className="mx-3 overflow-hidden rounded-[14px]">
      <GoalFlash show={goalFlash} />
      <MatchBoard match={match} showLiveLink />
    </div>
  )
}
