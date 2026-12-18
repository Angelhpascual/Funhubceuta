import { NextResponse } from 'next/server'
import {
  upsertSubscription,
  deleteSubscription,
} from '@/infrastructure/supabase/PushSubscriptionsRepository'
import { isPushEndpoint } from '@/infrastructure/push/pushEndpoint'
import { allowRequest, tooManyRequests } from '@/infrastructure/security/rateLimit'
import { withApi } from '@/lib/apiError'
import { getAppEnv } from '@/lib/appEnv'

const LIMIT = { scope: 'push-subscribe', limit: 30, windowSeconds: 3600 }

const isKey = (value: unknown): value is string =>
  typeof value === 'string' && /^[\w+/=-]{1,200}$/.test(value)

export const POST = withApi(async (request: Request) => {
  if (!(await allowRequest(request, LIMIT))) return tooManyRequests()

  const { endpoint, keys } = await request.json()
  if (!isPushEndpoint(endpoint) || !isKey(keys?.p256dh) || !isKey(keys?.auth)) {
    return NextResponse.json({ error: 'Invalid subscription' }, { status: 400 })
  }

  await upsertSubscription({
    endpoint,
    p256dh: keys.p256dh,
    auth: keys.auth,
    user_agent: request.headers.get('user-agent')?.slice(0, 300),
    environment: getAppEnv(),
  })
  return NextResponse.json({ ok: true })
})

export const DELETE = withApi(async (request: Request) => {
  const { endpoint } = await request.json()
  if (!isPushEndpoint(endpoint))
    return NextResponse.json({ error: 'Invalid subscription' }, { status: 400 })
  await deleteSubscription(endpoint)
  return NextResponse.json({ ok: true })
})
