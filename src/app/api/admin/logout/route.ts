import { NextResponse } from 'next/server'
import { checkAdminAuth, revokeAdminSessions } from '@/infrastructure/admin/auth'
import { ADMIN_COOKIE } from '@/infrastructure/admin/sessionToken'
import { withApi } from '@/lib/apiError'

export const POST = withApi(async () => {
  // Only a real admin session may close the others.
  if (await checkAdminAuth()) await revokeAdminSessions()
  const res = NextResponse.json({ ok: true })
  res.cookies.set(ADMIN_COOKIE, '', { maxAge: 0, path: '/' })
  return res
})
