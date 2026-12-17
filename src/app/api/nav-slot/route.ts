import { NextResponse } from 'next/server'
import { getConfig } from '@/infrastructure/supabase/AppConfigRepository'
import { withApi } from '@/lib/apiError'
import { getAppEnv } from '@/lib/appEnv'

// Reads live config on every uncached request; never prerender it.
export const dynamic = 'force-dynamic'

// Public on purpose: every visitor needs these two flags to know whether to
// show the Live tab. Anything else about the live mode stays behind
// /api/admin/live-control.
export const GET = withApi(async () => {
  const [live, mercado] = await Promise.all([getConfig('live_active'), getConfig('mercado_active')])
  return NextResponse.json(
    { liveActive: live === 'true', mercadoActive: mercado === 'true' },
    {
      headers: {
        'Cache-Control':
          getAppEnv() === 'production' ? 's-maxage=20, stale-while-revalidate=10' : 'no-store',
      },
    }
  )
})
