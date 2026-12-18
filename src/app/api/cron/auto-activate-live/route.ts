import { NextResponse } from 'next/server'
import { verifyCronRequest, cronUnauthorized } from '@/infrastructure/cron/auth'
import { getConfig } from '@/infrastructure/supabase/AppConfigRepository'
import { MatchesSupabaseRepository } from '@/infrastructure/supabase/MatchesSupabaseRepository'
import { madridDateTimeToUtc } from '@/lib/madridTime'
import { activateLive } from '@/infrastructure/live/activateLive'
import { enqueueLiveTick } from '@/infrastructure/live/enqueueLiveTick'
import { logCron } from '@/infrastructure/supabase/logCron'
import { alertCronProblem } from '@/infrastructure/cron/runCron'
import { fetchWithTimeout } from '@/lib/fetchWithTimeout'
import { ESPN_BASE as ESPN } from '@/lib/constants'
import {
  findCeutaEvent,
  parseMatchCore,
  guardMatchState,
} from '@/infrastructure/espn/parseLiveMatch'

// If live is on but the self-chaining tick has been silent this long, the chain
// broke (a failed enqueue, a dropped message): restart it.
const TICK_STALE_MS = 3 * 60 * 1000
const PRE_KICKOFF_WINDOW_MS = 15 * 60 * 1000
const POST_KICKOFF_SAFETY_WINDOW_MS = 90 * 60 * 1000

const repo = new MatchesSupabaseRepository()

// ESPN is the source of truth for "is Ceuta about to play / playing right now".
// The DB fixture comes from scraping the club site and can be missing, stale or
// have no kickoff time (28-29 Nov: Granada–Ceuta never made it into the DB as an
// upcoming match, so live mode never activated and nothing was pushed).
async function espnMatchStatus(): Promise<{
  state: 'pre' | 'in' | 'post'
  kickoff: Date | null
} | null> {
  const res = await fetchWithTimeout(`${ESPN}/scoreboard`, { cache: 'no-store' }, 15_000)
  if (!res.ok) return null
  const event = findCeutaEvent(await res.json())
  const core = event ? parseMatchCore(event) : null
  if (!core) return null
  const kickoff =
    core.startDate && Number.isFinite(new Date(core.startDate).getTime())
      ? new Date(core.startDate)
      : null
  return { state: guardMatchState(core.state, kickoff ? kickoff.toISOString() : null), kickoff }
}

function inWindow(kickoff: Date, now = Date.now()) {
  return (
    now >= kickoff.getTime() - PRE_KICKOFF_WINDOW_MS &&
    now <= kickoff.getTime() + POST_KICKOFF_SAFETY_WINDOW_MS
  )
}

async function autoActivateLive() {
  const t0 = Date.now()
  try {
    const alreadyActive = (await getConfig('live_active')) === 'true'
    if (alreadyActive) {
      const lastTickRaw = await getConfig('live_last_tick')
      const lastTick = lastTickRaw ? new Date(lastTickRaw).getTime() : NaN
      const stale = !Number.isFinite(lastTick) || Date.now() - lastTick > TICK_STALE_MS
      if (stale) {
        await enqueueLiveTick(0)
        const result = { restartedTick: true as const }
        await logCron('auto-activate-live', 'success', Date.now() - t0, result)
        return result
      }
      const result = { skipped: 'already-active' as const }
      await logCron('auto-activate-live', 'success', Date.now() - t0, result)
      return result
    }

    const next = await repo.getNextMatch()
    const dbKickoff = next ? madridDateTimeToUtc(next.date, next.time) : null
    const dbKickoffValid = !!dbKickoff && Number.isFinite(dbKickoff.getTime())

    let source: 'db' | 'espn' = 'db'
    let shouldActivate = dbKickoffValid && inWindow(dbKickoff!)

    if (!shouldActivate) {
      // DB has no usable fixture for now (none, stale, or no kickoff time):
      // ask ESPN directly before giving up.
      const espn = await espnMatchStatus().catch(() => null)
      if (
        espn &&
        (espn.state === 'in' || (espn.state === 'pre' && espn.kickoff && inWindow(espn.kickoff)))
      ) {
        shouldActivate = true
        source = 'espn'
      }
      if (!shouldActivate) {
        if (!next || !dbKickoffValid) {
          // Neither the DB nor ESPN knows of a match about to start. Only worth
          // flagging when the DB itself is the problem (no fixture / no time).
          await alertCronProblem(
            'auto-activate-live',
            'empty',
            next
              ? 'El próximo partido en la BD no tiene hora válida.'
              : 'No hay próximo partido en la BD; el directo solo se activará si ESPN lo muestra.'
          )
        }
        // Regardless of the above: ESPN itself may know a kickoff that's
        // already inside the activation window right now (e.g. its state
        // disagrees — stuck on 'post', or the event didn't match on team —
        // so the check above never flipped shouldActivate) and still nothing
        // got activated. That's not "too early", it's a live miss in
        // progress — this is the exact shape of the 29-Nov Granada–Ceuta
        // failure, which at the time had no alert at all. Flag it
        // immediately instead of only noticing after the fact.
        if (espn?.kickoff && inWindow(espn.kickoff)) {
          await alertCronProblem(
            'auto-activate-live',
            'error',
            `El directo no se activó cerca del inicio del partido (kickoff ${espn.kickoff.toISOString()}, estado ESPN: ${espn.state}). Revisa manualmente.`
          )
        }
        const result = next
          ? {
              skipped: 'outside-window' as const,
              kickoff: dbKickoffValid ? dbKickoff!.toISOString() : null,
            }
          : { skipped: 'no-upcoming-match' as const }
        await logCron('auto-activate-live', 'success', Date.now() - t0, result)
        return result
      }
    }

    const activated = await activateLive()
    const result = { activated: true as const, source, ...activated }
    await logCron('auto-activate-live', 'success', Date.now() - t0, result)
    return result
  } catch (err) {
    await logCron('auto-activate-live', 'error', Date.now() - t0, { error: String(err) })
    throw err
  }
}

export async function POST(request: Request) {
  if (!(await verifyCronRequest(request))) return cronUnauthorized()
  const { searchParams } = new URL(request.url)
  const testMode = searchParams.get('test') === 'true'
  const result = await autoActivateLive()
  return NextResponse.json({ ok: true, testMode: testMode || undefined, ...result })
}

export async function GET(request: Request) {
  if (process.env.NODE_ENV === 'production') {
    return NextResponse.json({ error: 'Use POST in production' }, { status: 405 })
  }
  const { searchParams } = new URL(request.url)
  const testMode = searchParams.get('test') === 'true'
  const result = await autoActivateLive()
  return NextResponse.json({ ok: true, testMode: testMode || undefined, ...result })
}
