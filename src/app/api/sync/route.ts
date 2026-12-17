import { NextResponse } from 'next/server'
import { verifyCronRequest, cronUnauthorized } from '@/infrastructure/cron/auth'
import { callCron } from '@/infrastructure/cron/callCron'

// Master sync endpoint — runs all scrapers in sequence
// Usage: GET /api/sync?secret=$TEST_SECRET (local) or POST from QStash (production)

const STEPS = {
  standings: '/api/standings/sync',
  news: '/api/cron/news',
  matches: '/api/cron/matches',
  stats: '/api/cron/stats',
}

async function runSync(request: Request) {
  if (process.env.NODE_ENV === 'production' && !(await verifyCronRequest(request))) return cronUnauthorized()

  const results: Record<string, unknown> = {}
  for (const [name, path] of Object.entries(STEPS)) {
    try {
      results[name] = await callCron(path)
    } catch (err) {
      results[name] = { error: String(err) }
    }
  }
  return NextResponse.json({ ok: true, results })
}

export const GET = runSync
export const POST = runSync
