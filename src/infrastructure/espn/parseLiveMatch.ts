import type { LiveEvent } from '@/domain/match/LiveMatch'
import { madridDateTimeToUtc } from '@/lib/madridTime'

// Shared between /api/live (page data, with lineups/stats/caching on top)
// and /api/cron/live (push-notification trigger) — both used to carry their
// own near-identical copy of this parsing, which could silently drift apart.

export interface EspnMatchCore {
  espnId: string
  state: 'pre' | 'in' | 'post'
  // false for a postponed or abandoned match, which ESPN reports as 'post' 0-0.
  completed: boolean
  calledOff: boolean
  status: string
  clock: string
  homeTeamId: string
  awayTeamId: string
  homeTeam: string
  awayTeam: string
  homeScore: number
  awayScore: number
  venue: string
  startDate: string
}

// ESPN's scoreboard lists every match of the division — find the one
// involving Ceuta. There's no team-id filter on this endpoint, so matching
// on "ceuta" appearing anywhere in the serialized event is what both
// original copies did; kept as-is rather than risk missing a shape ESPN
// doesn't document.
export function findCeutaEvent(scoreboard: unknown): Record<string, unknown> | null {
  const events = ((scoreboard as Record<string, unknown> | null)?.events as unknown[]) ?? []
  const found = events.find((e) => JSON.stringify(e).toLowerCase().includes('ceuta'))
  return (found as Record<string, unknown> | undefined) ?? null
}

export function parseMatchCore(ceutaEvent: Record<string, unknown>): EspnMatchCore | null {
  const competition = (ceutaEvent.competitions as Record<string, unknown>[] | undefined)?.[0]
  if (!competition) return null

  const status = competition.status as Record<string, unknown> | undefined
  const statusType = status?.type as Record<string, unknown> | undefined
  const competitors = competition.competitors as Record<string, unknown>[] | undefined
  const home = competitors?.find((c) => c.homeAway === 'home')
  const away = competitors?.find((c) => c.homeAway === 'away')
  const homeTeamData = home?.team as Record<string, unknown> | undefined
  const awayTeamData = away?.team as Record<string, unknown> | undefined
  const venue = competition.venue as Record<string, unknown> | undefined

  return {
    espnId: String(ceutaEvent.id ?? ''),
    state: ((statusType?.state as string) ?? 'pre') as 'pre' | 'in' | 'post',
    completed: statusType?.completed !== false,
    calledOff: /POSTPONED|CANCELED|ABANDONED/.test(String(statusType?.name ?? '')),
    status: (statusType?.description as string) ?? '',
    clock: (status?.displayClock as string) ?? '',
    homeTeamId: String(homeTeamData?.id ?? ''),
    awayTeamId: String(awayTeamData?.id ?? ''),
    homeTeam: (homeTeamData?.displayName as string) ?? '',
    awayTeam: (awayTeamData?.displayName as string) ?? '',
    homeScore: parseInt((home?.score as string) ?? '0'),
    awayScore: parseInt((away?.score as string) ?? '0'),
    venue: (venue?.fullName as string) ?? '',
    startDate: (ceutaEvent.date as string) ?? '',
  }
}

// ESPN occasionally seeds an upcoming fixture with a corrupt 'in' or 'post'
// state before kickoff actually happens — neither is possible before the
// ball rolls, so both get downgraded to 'pre' when the DB kickoff is still
// in the future. A live match is also considered stale (back to 'pre') if
// its kickoff was more than 4 hours ago and ESPN still claims it's 'in'.
export function guardMatchState(
  state: 'pre' | 'in' | 'post',
  kickoffIso: string | null | undefined
): 'pre' | 'in' | 'post' {
  if (state === 'pre' || !kickoffIso) return state
  const diffHours = (Date.now() - new Date(kickoffIso).getTime()) / 3_600_000
  if (diffHours < 0) return 'pre'
  if (state === 'in' && diffHours > 4) return 'pre'
  return state
}

function toIso(date: Date): string | null {
  return Number.isFinite(date.getTime()) ? date.toISOString() : null
}

// The match state to trust: ESPN's, corrected with the real kickoff and with
// whether the match was actually played to the end. The stored kickoff wins; a
// match stored without a time falls back to ESPN's own kickoff.
export function resolveMatchState(
  core: Pick<EspnMatchCore, 'state' | 'completed' | 'startDate'>,
  dbMatch: { date: string; time: string } | null
): 'pre' | 'in' | 'post' {
  const dbKickoff = dbMatch
    ? toIso(madridDateTimeToUtc(String(dbMatch.date).slice(0, 10), dbMatch.time))
    : null
  const state = guardMatchState(core.state, dbKickoff ?? toIso(new Date(core.startDate)))
  return state === 'post' && !core.completed ? 'pre' : state
}

// Goal/card events from ESPN's play-by-play. Substitutions are intentionally
// excluded — neither original caller surfaced them (the LiveEvent type
// allows 'substitution', but it was never reachable past this filter).
export function parseLiveEvents(summary: unknown, homeTeamId: string): LiveEvent[] {
  const plays = ((summary as Record<string, unknown> | null)?.plays as unknown[]) ?? []

  return plays
    .filter((p) => {
      const t = (
        (((p as Record<string, unknown>).type as Record<string, unknown> | undefined)
          ?.text as string) ?? ''
      ).toLowerCase()
      return t.includes('goal') || t.includes('yellow') || t.includes('red')
    })
    .map((p) => {
      const play = p as Record<string, unknown>
      const typeText = (
        ((play.type as Record<string, unknown> | undefined)?.text as string) ?? ''
      ).toLowerCase()
      const clock = play.clock as Record<string, unknown> | undefined
      const participants = play.participants as Record<string, unknown>[] | undefined
      const athlete = participants?.[0]?.athlete as Record<string, unknown> | undefined

      const type: LiveEvent['type'] = typeText.includes('yellow')
        ? 'yellowCard'
        : typeText.includes('red')
          ? 'redCard'
          : 'goal'

      const playTeamId = String((play.team as Record<string, unknown> | undefined)?.id ?? '')

      return {
        type,
        minute: (clock?.displayValue as string) ?? '',
        team: playTeamId === homeTeamId ? 'home' : 'away',
        playerName: (athlete?.displayName as string) ?? '',
      } satisfies LiveEvent
    })
}
