import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('next/headers', () => ({ cookies: vi.fn() }))
vi.mock('@/infrastructure/supabase/AppConfigRepository', () => ({
  getConfig: vi.fn(),
  setConfig: vi.fn(),
}))

import { cookies } from 'next/headers'
import { getConfig } from '@/infrastructure/supabase/AppConfigRepository'
import { checkAdminAuth, isAdminPassword, unauthorizedResponse } from '../auth'
import { createSessionToken, readSessionToken } from '../sessionToken'

const PASSWORD = 'supersecret'
const DAY = 86_400_000

const withCookie = (value?: string) =>
  vi.mocked(cookies).mockResolvedValue({ get: () => (value ? { value } : undefined) } as never)

beforeEach(() => {
  vi.resetAllMocks()
  process.env.ADMIN_PASSWORD = PASSWORD
  vi.mocked(getConfig).mockResolvedValue(null)
})

describe('session token', () => {
  it('is rejected when altered, signed with another password or older than 30 days', async () => {
    const token = await createSessionToken(PASSWORD)
    const [issued, ...rest] = token.split('.')
    expect(await readSessionToken(token, PASSWORD)).toBe(Number(issued))
    expect(await readSessionToken([Number(issued) + 1, ...rest].join('.'), PASSWORD)).toBeNull()
    expect(await readSessionToken(token, 'other')).toBeNull()
    expect(
      await readSessionToken(await createSessionToken(PASSWORD, Date.now() - 31 * DAY), PASSWORD)
    ).toBeNull()
  })
})

describe('isAdminPassword', () => {
  it('accepts only the configured password', () => {
    expect(isAdminPassword(PASSWORD)).toBe(true)
    expect(isAdminPassword('supersecreT')).toBe(false)
    expect(isAdminPassword(undefined)).toBe(false)
    delete process.env.ADMIN_PASSWORD
    expect(isAdminPassword('')).toBe(false)
  })
})

describe('checkAdminAuth', () => {
  it('accepts a valid session', async () => {
    withCookie(await createSessionToken(PASSWORD))
    expect(await checkAdminAuth()).toBe(true)
  })

  it('rejects a missing or forged cookie, or an unset password', async () => {
    withCookie()
    expect(await checkAdminAuth()).toBe(false)
    withCookie('bad-token')
    expect(await checkAdminAuth()).toBe(false)
    withCookie(await createSessionToken(PASSWORD))
    delete process.env.ADMIN_PASSWORD
    expect(await checkAdminAuth()).toBe(false)
  })

  it('rejects a session opened before the last logout', async () => {
    withCookie(await createSessionToken(PASSWORD, Date.now() - 1000))
    vi.mocked(getConfig).mockResolvedValue(String(Date.now()))
    expect(await checkAdminAuth()).toBe(false)
  })

  it('rejects when it cannot tell whether the session was closed', async () => {
    withCookie(await createSessionToken(PASSWORD))
    vi.mocked(getConfig).mockRejectedValue(new Error('db down'))
    expect(await checkAdminAuth()).toBe(false)
  })
})

describe('unauthorizedResponse', () => {
  it('returns 401 with error body', async () => {
    const res = unauthorizedResponse()
    expect(res.status).toBe(401)
    expect((await res.json()).error).toBe('Unauthorized')
  })
})
