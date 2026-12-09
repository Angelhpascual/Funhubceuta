import { NextResponse } from 'next/server'
import { dispatchGroup } from '@/infrastructure/cron/dispatchHandler'

export const maxDuration = 30

// One route per group (not ?group=) because QStash schedule destinations can't
// carry a query string reliably.
export async function POST(request: Request) {
  return dispatchGroup(request, 'weekly')
}

export async function GET() {
  return NextResponse.json({ error: 'Use POST' }, { status: 405 })
}
