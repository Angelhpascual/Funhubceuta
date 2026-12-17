import 'server-only'
import { NextResponse } from 'next/server'

// The real error goes to the server log only: it can describe tables, columns
// or internal services, and these responses are public.
export function apiError(err: unknown, status = 500): NextResponse {
  console.error('[api]', err)
  return NextResponse.json({ error: 'Error interno. Inténtalo de nuevo.' }, { status })
}

export function withApi<T extends unknown[]>(
  handler: (...args: T) => Promise<NextResponse>
): (...args: T) => Promise<NextResponse> {
  return async (...args: T) => {
    try {
      return await handler(...args)
    } catch (err) {
      return apiError(err)
    }
  }
}
