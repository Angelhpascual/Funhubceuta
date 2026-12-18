import { NextResponse } from 'next/server'
import { getActiveMvpSession, getMvpVoteTallies } from '@/infrastructure/supabase/MvpRepository'
import { withApi } from '@/lib/apiError'

export const revalidate = 0

// Same answer for everyone, so all open apps share one database read.
const SHARED = { headers: { 'Cache-Control': 's-maxage=10, stale-while-revalidate=20' } }

export const GET = withApi(async () => {
  const session = await getActiveMvpSession()
  if (!session) return NextResponse.json({ session: null }, SHARED)

  const tallies =
    session.status === 'open' || session.status === 'closed'
      ? await getMvpVoteTallies(
          session.id,
          session.candidates.map((c) => c.id)
        )
      : []

  return NextResponse.json({ session, tallies }, SHARED)
})
