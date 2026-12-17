import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/infrastructure/security/rateLimit', () => ({
  allowRequest: vi.fn(),
  tooManyRequests: () => new Response('{}', { status: 429 }),
}))

import { allowRequest } from '@/infrastructure/security/rateLimit'
import { readSessionToken } from '@/infrastructure/admin/sessionToken'
import { POST } from '../route'

const ADMIN_PASSWORD = 'supersecret'

beforeEach(() => {
  vi.resetAllMocks()
  vi.mocked(allowRequest).mockResolvedValue(true)
  process.env.ADMIN_PASSWORD = ADMIN_PASSWORD
})

function makeRequest(body: unknown) {
  return new Request('http://localhost/api/admin/auth', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

describe('POST /api/admin/auth', () => {
  it('returns 401 for wrong password', async () => {
    const res = await POST(makeRequest({ password: 'wrong' }))
    expect(res.status).toBe(401)
    const body = await res.json()
    expect(body.error).toBeTruthy()
  })

  it('returns ok:true and sets cookie for correct password', async () => {
    const res = await POST(makeRequest({ password: ADMIN_PASSWORD }))
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.ok).toBe(true)
    const cookie = res.headers.get('Set-Cookie')
    expect(cookie).toContain('admin_session')
    expect(cookie).toContain('HttpOnly')
  })

  it('returns 401 when ADMIN_PASSWORD env is not set', async () => {
    delete process.env.ADMIN_PASSWORD
    const res = await POST(makeRequest({ password: 'anything' }))
    expect(res.status).toBe(401)
  })

  it('issues a different valid session on each login', async () => {
    const login = async () => {
      const res = await POST(makeRequest({ password: ADMIN_PASSWORD }))
      return /admin_session=([^;]+)/.exec(res.headers.get('Set-Cookie') ?? '')![1]
    }
    const [first, second] = [await login(), await login()]
    expect(first).not.toBe(second)
    expect(await readSessionToken(first, ADMIN_PASSWORD)).toBeTypeOf('number')
  })

  it('stops password guessing, even with the right password', async () => {
    vi.mocked(allowRequest).mockResolvedValue(false)
    const res = await POST(makeRequest({ password: ADMIN_PASSWORD }))
    expect(res.status).toBe(429)
    expect(res.headers.get('Set-Cookie')).toBeNull()
  })
})
