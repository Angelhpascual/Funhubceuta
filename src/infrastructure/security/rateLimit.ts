import { createHash } from 'crypto'
import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/infrastructure/supabase/adminClient'

type Limit = { scope: string; limit: number; windowSeconds: number }

const memory = new Map<string, { hits: number; resetAt: number }>()

function allowInMemory(key: string, { limit, windowSeconds }: Limit): boolean {
  const now = Date.now()
  const entry = memory.get(key)
  if (!entry || now >= entry.resetAt) {
    if (memory.size > 5_000) memory.clear()
    memory.set(key, { hits: 1, resetAt: now + windowSeconds * 1000 })
    return limit >= 1
  }
  entry.hits++
  return entry.hits <= limit
}

// Vercel sets x-forwarded-for itself, so its first entry is the real client.
// Only a salted hash of the address is stored.
function clientKey(request: Request, scope: string): string {
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown'
  const salt = process.env.SUPABASE_SERVICE_ROLE_KEY ?? ''
  return `${scope}:${createHash('sha256').update(`${salt}:${ip}`).digest('hex').slice(0, 32)}`
}

/**
 * Counts this attempt and says whether the client is still within the limit.
 * The count lives in the database because each serverless instance has its own
 * memory; if the database can't answer, a per-instance count takes over.
 */
export async function allowRequest(request: Request, limit: Limit): Promise<boolean> {
  const key = clientKey(request, limit.scope)
  try {
    const { data, error } = await supabaseAdmin.rpc('hit_rate_limit', {
      p_key: key,
      p_limit: limit.limit,
      p_window_seconds: limit.windowSeconds,
    })
    if (error || typeof data !== 'boolean') return allowInMemory(key, limit)
    return data
  } catch {
    return allowInMemory(key, limit)
  }
}

export function tooManyRequests() {
  return NextResponse.json({ error: 'Demasiados intentos. Espera un momento.' }, { status: 429 })
}
