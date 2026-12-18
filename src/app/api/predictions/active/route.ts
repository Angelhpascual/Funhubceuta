import { NextResponse } from 'next/server'
import {
  getActivePredictionSession,
  getUserPrediction,
} from '@/infrastructure/supabase/PredictionRepository'
import { isFingerprint } from '@/lib/fingerprint'
import { withApi } from '@/lib/apiError'

export const revalidate = 0

const NO_STORE = { headers: { 'Cache-Control': 'no-store' } }

export const GET = withApi(async (request: Request) => {
  // In a header, not in the URL: it identifies the fan and URLs end up in logs.
  const fingerprint = request.headers.get('x-fingerprint')

  const session = await getActivePredictionSession()
  if (!session) return NextResponse.json({ session: null, mine: null }, NO_STORE)

  const mine = isFingerprint(fingerprint) ? await getUserPrediction(session.id, fingerprint) : null
  return NextResponse.json({ session, mine }, NO_STORE)
})
