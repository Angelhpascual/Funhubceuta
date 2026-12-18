import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { ADMIN_COOKIE, readSessionToken } from '@/infrastructure/admin/sessionToken'

export async function middleware(request: NextRequest) {
  if (request.nextUrl.pathname === '/admin/login') return NextResponse.next()

  const session = await readSessionToken(
    request.cookies.get(ADMIN_COOKIE)?.value,
    process.env.ADMIN_PASSWORD
  )
  if (session === null) return NextResponse.redirect(new URL('/admin/login', request.url))

  return NextResponse.next()
}

export const config = {
  matcher: ['/admin/:path*'],
}
