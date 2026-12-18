import { createHash, timingSafeEqual } from 'crypto'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { NextResponse } from 'next/server'
import { getConfig, setConfig } from '@/infrastructure/supabase/AppConfigRepository'
import { ADMIN_COOKIE, readSessionToken } from './sessionToken'

const REVOKED_AT_KEY = 'admin_sessions_revoked_at'

export function isAdminPassword(candidate: unknown): candidate is string {
  const password = process.env.ADMIN_PASSWORD
  if (!password || typeof candidate !== 'string') return false
  const digest = (value: string) => createHash('sha256').update(value).digest()
  return timingSafeEqual(digest(candidate), digest(password))
}

export async function checkAdminAuth(): Promise<boolean> {
  const cookieStore = await cookies()
  const issuedAt = await readSessionToken(
    cookieStore.get(ADMIN_COOKIE)?.value,
    process.env.ADMIN_PASSWORD
  )
  if (issuedAt === null) return false
  try {
    return issuedAt > Number((await getConfig(REVOKED_AT_KEY)) ?? 0)
  } catch {
    // Can't tell whether the session was closed: don't let it through.
    return false
  }
}

/** Closes every open admin session, including a copied cookie. */
export async function revokeAdminSessions(): Promise<void> {
  await setConfig(REVOKED_AT_KEY, String(Date.now()))
}

/** For admin pages that load data on the server: the middleware can't see closed sessions. */
export async function requireAdminPage(): Promise<void> {
  if (!(await checkAdminAuth())) redirect('/admin/login')
}

export function unauthorizedResponse() {
  return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
}
