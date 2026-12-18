export const maxDuration = 60

import { revalidatePath } from 'next/cache'
import { NextResponse } from 'next/server'
import { alertCronProblem } from '@/infrastructure/cron/runCron'
import { logCron } from '@/infrastructure/supabase/logCron'
import { verifyCronRequest, cronUnauthorized } from '@/infrastructure/cron/auth'
import {
  scrapeNextMatches,
  scrapeRecentForm,
  scrapeRecentResults,
} from '@/infrastructure/scrapers/adceutaScraper'
import { MatchesSupabaseRepository } from '@/infrastructure/supabase/MatchesSupabaseRepository'
import {
  closeFinishedMatchesFromEspn,
  persistCeutaForm,
} from '@/infrastructure/matches/closeFinishedMatches'

const repo = new MatchesSupabaseRepository()

// closeFinishedMatchesFromEspn also runs on its own, much more frequent cron
// (cron/close-finished-matches) — kept here too as a second pass on top of
// the weekly fixture refresh, since it's cheap and idempotent.
async function syncMatches() {
  const t0 = Date.now()
  // A failure here is no reason to skip the fixture sync
  const closed = await closeFinishedMatchesFromEspn(repo).catch(async (err) => {
    await logCron('matches', 'error', Date.now() - t0, {
      stage: 'closeFinishedMatches',
      error: String(err),
    })
    return [] as string[]
  })

  const [matches, scrapedForm, results] = await Promise.all([
    scrapeNextMatches(),
    scrapeRecentForm(),
    scrapeRecentResults(10),
  ])

  if (matches.length === 0) {
    await alertCronProblem(
      'matches',
      'empty',
      'El scraper de partidos devolvió 0 partidos próximos.'
    )
  }
  await repo.upsertMatches(matches)
  await repo.upsertResults(results)

  // Prefer the DB-derived form (now kept current by closeFinishedMatchesFromEspn
  // above) over the club site's scrape, which shares the same staleness problem.
  const dbForm = await repo.fetchRecentForm(5)
  const form = dbForm.length > 0 ? dbForm : scrapedForm
  await persistCeutaForm(form)
  revalidatePath('/partidos')

  const result = { matches: matches.length, form, closedViaEspn: closed }
  await logCron('matches', 'success', Date.now() - t0, result)
  return result
}

async function syncMatchesSafe() {
  const t0 = Date.now()
  try {
    return await syncMatches()
  } catch (err) {
    await logCron('matches', 'error', Date.now() - t0, { error: String(err) })
    throw err
  }
}

export async function POST(request: Request) {
  if (!(await verifyCronRequest(request))) return cronUnauthorized()
  const count = await syncMatchesSafe()
  return NextResponse.json({ ok: true, count })
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const secret = searchParams.get('secret')
  if (process.env.NODE_ENV === 'production' && secret !== process.env.TEST_SECRET) {
    return NextResponse.json({ error: 'Use POST via QStash in production' }, { status: 405 })
  }
  const count = await syncMatchesSafe()
  return NextResponse.json({ ok: true, count })
}
