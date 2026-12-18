import { NextResponse } from 'next/server'
import { verifyCronRequest, cronUnauthorized } from '@/infrastructure/cron/auth'
import { ESPN_BASE as ESPN } from '@/lib/constants'
import { fetchWithTimeout } from '@/lib/fetchWithTimeout'
import { logCron } from '@/infrastructure/supabase/logCron'
import { sendPush } from '@/infrastructure/push/sendPush'
import { MSG } from '../live/messages'
import {
  findCeutaEvent,
  parseMatchCore,
  resolveMatchState,
} from '@/infrastructure/espn/parseLiveMatch'
import { MatchesSupabaseRepository } from '@/infrastructure/supabase/MatchesSupabaseRepository'
import { madridDateString } from '@/lib/madridTime'
import { getConfig, setConfig } from '@/infrastructure/supabase/AppConfigRepository'

const matchesRepo = new MatchesSupabaseRepository()

async function getTodayMatch() {
  const res = await fetchWithTimeout(`${ESPN}/scoreboard`, { cache: 'no-store' }, 15_000)
  if (!res.ok) return null

  const sb = await res.json()
  // Shared parsing (same as cron/live and /api/live) instead of a third,
  // independently-hand-rolled ESPN reader — this file used to parse the
  // scoreboard itself with no corrupt-state guard at all, so the exact ESPN
  // glitch that broke live tracking for Castellón-Ceuta (a 'post'/'in' state
  // seeded before real kickoff) would have silently killed this reminder too.
  const event = findCeutaEvent(sb)
  if (!event) return null

  const core = parseMatchCore(event)
  if (!core) return null

  const dbMatch = await matchesRepo.fetchByEspnId(core.espnId)
  const state = resolveMatchState(core, dbMatch)
  if (core.calledOff) return null

  // ESPN's scoreboard lists the next matchday days in advance, so an upcoming
  // match is not necessarily today's.
  const kickoff = new Date(core.startDate)
  const matchDate = Number.isFinite(kickoff.getTime())
    ? madridDateString(kickoff)
    : String(dbMatch?.date ?? '').slice(0, 10)
  if (matchDate !== madridDateString(new Date())) return null

  // Solo notificar si el partido no ha empezado aún
  if (state !== 'pre') return null

  const kickoffTime = core.startDate
    ? new Date(core.startDate).toLocaleTimeString('es-ES', {
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'Europe/Madrid',
      })
    : null

  return {
    homeTeam: core.homeTeam,
    awayTeam: core.awayTeam,
    venue: core.venue || 'Alfonso Murube',
    kickoffTime,
  }
}

async function sendMatchDayPush(match: Awaited<ReturnType<typeof getTodayMatch>>) {
  if (!match) return 0

  const ceutaIsHome = match.homeTeam.toLowerCase().includes('ceuta')
  const rival = ceutaIsHome ? match.awayTeam : match.homeTeam
  // sendPush() only sends from production: a preview must never reach real fans.
  const { sent } = await sendPush({
    ...MSG.matchDay(rival, match.kickoffTime, ceutaIsHome),
    tag: 'match-day',
    url: '/partidos',
  })
  return sent
}

async function runMatchDay() {
  const t0 = Date.now()
  try {
    const match = await getTodayMatch()
    // One reminder per day: a QStash retry (timeout, a failed log write) must
    // not push the same reminder to every subscriber again.
    const sentKey = `match_day_sent:${madridDateString(new Date())}`
    if (match && (await getConfig(sentKey))) {
      await logCron('match-day', 'success', Date.now() - t0, { skipped: 'already-sent' })
      return { match: 'found', sent: 0, skipped: 'already-sent' as const }
    }
    const sent = await sendMatchDayPush(match)
    if (match && sent > 0) await setConfig(sentKey, new Date().toISOString())
    await logCron('match-day', 'success', Date.now() - t0, {
      match: match ? 'found' : 'none',
      sent,
    })
    return { match: match ? 'found' : 'none', sent }
  } catch (err) {
    await logCron('match-day', 'error', Date.now() - t0, { error: String(err) })
    throw err
  }
}

// ── Routes ────────────────────────────────────────────────────────────────
export async function POST(request: Request) {
  if (!(await verifyCronRequest(request))) return cronUnauthorized()
  const result = await runMatchDay()
  return NextResponse.json({ ok: true, ...result })
}

export async function GET(_request: Request) {
  if (process.env.NODE_ENV === 'production') {
    return NextResponse.json({ error: 'Use POST in production' }, { status: 405 })
  }
  const result = await runMatchDay()
  return NextResponse.json({ ok: true, ...result })
}
