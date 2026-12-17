import { NextResponse } from 'next/server'
import { scrapeAllScheduled } from '@/infrastructure/scrapers/adceutaScraper'
import { MatchesSupabaseRepository } from '@/infrastructure/supabase/MatchesSupabaseRepository'
import { CURRENT_MATCH_SEASON } from '@/lib/constants'
import { withApi } from '@/lib/apiError'

export const GET = withApi(async (request: Request) => {
  const { searchParams } = new URL(request.url)
  const secret = searchParams.get('secret')

  if (secret !== process.env.TEST_SECRET) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const matches = await scrapeAllScheduled()
  if (matches.length === 0) {
    return NextResponse.json({ ok: false, error: 'No matches found from ESPN' })
  }

  // Same path as the weekly cron: updates in place and never leaves the calendar empty.
  await new MatchesSupabaseRepository().upsertMatches(matches)

  return NextResponse.json({ ok: true, inserted: matches.length, season: CURRENT_MATCH_SEASON })
})
