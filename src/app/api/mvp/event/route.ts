import { NextResponse } from 'next/server'
import { logMvpEvent } from '@/infrastructure/supabase/MvpRepository'
import { allowRequest, tooManyRequests } from '@/infrastructure/security/rateLimit'
import { isFingerprint } from '@/lib/fingerprint'
import { withApi } from '@/lib/apiError'

const ALLOWED_EVENTS = ['banner_click', 'sheet_open', 'vote_cast']
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i

export const POST = withApi(async (request: Request) => {
  if (!(await allowRequest(request, { scope: 'mvp-event', limit: 120, windowSeconds: 3600 })))
    return tooManyRequests()

  const { sessionId, event, fingerprint } = await request.json()
  if (typeof sessionId !== 'string' || !UUID.test(sessionId) || !ALLOWED_EVENTS.includes(event)) {
    return NextResponse.json({ ok: false }, { status: 400 })
  }
  await logMvpEvent(sessionId, event, isFingerprint(fingerprint) ? fingerprint : null)
  return NextResponse.json({ ok: true })
})
