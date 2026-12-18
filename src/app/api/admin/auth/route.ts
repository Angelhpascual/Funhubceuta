import { NextResponse } from 'next/server'
import { isAdminPassword } from '@/infrastructure/admin/auth'
import {
  ADMIN_COOKIE,
  ADMIN_SESSION_SECONDS,
  createSessionToken,
} from '@/infrastructure/admin/sessionToken'
import { allowRequest, tooManyRequests } from '@/infrastructure/security/rateLimit'
import { withApi } from '@/lib/apiError'

export const POST = withApi(async (request: Request) => {
  if (!(await allowRequest(request, { scope: 'admin-login', limit: 10, windowSeconds: 900 }))) {
    return tooManyRequests()
  }

  const { password } = await request.json()
  if (!isAdminPassword(password)) {
    return NextResponse.json({ error: 'Contraseña incorrecta' }, { status: 401 })
  }

  const res = NextResponse.json({ ok: true })
  res.cookies.set(ADMIN_COOKIE, await createSessionToken(password), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: ADMIN_SESSION_SECONDS,
    path: '/',
  })
  return res
})
