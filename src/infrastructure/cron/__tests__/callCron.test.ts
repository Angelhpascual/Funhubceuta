import { describe, it, expect, vi, afterEach } from 'vitest'
import { callCron } from '../callCron'

afterEach(() => {
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

describe('callCron', () => {
  it('sends the secret in a header, never in the address', async () => {
    vi.stubEnv('VERCEL_ENV', 'production')
    vi.stubEnv('NEXT_PUBLIC_BASE_URL', 'https://app.example')
    vi.stubEnv('TEST_SECRET', 's3cret')
    const fetchSpy = vi.spyOn(global, 'fetch').mockResolvedValue(new Response('{"ok":true}'))
    expect(await callCron('/api/cron/news')).toEqual({ ok: true })
    const [url, init] = fetchSpy.mock.calls[0]
    expect(url).toBe('https://app.example/api/cron/news')
    expect(init?.headers).toMatchObject({ 'x-cron-secret': 's3cret' })
  })
})
