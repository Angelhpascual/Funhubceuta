import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/infrastructure/supabase/MvpRepository', () => ({
  logMvpEvent: vi.fn(),
}))
vi.mock('@/infrastructure/security/rateLimit', () => ({
  allowRequest: vi.fn(),
  tooManyRequests: () => new Response('{}', { status: 429 }),
}))

import { allowRequest } from '@/infrastructure/security/rateLimit'
import { logMvpEvent } from '@/infrastructure/supabase/MvpRepository'
import { POST } from '../route'

beforeEach(() => {
  vi.resetAllMocks()
  vi.mocked(allowRequest).mockResolvedValue(true)
})

function makeReq(body: unknown) {
  return new Request('http://localhost/api/mvp/event', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

describe('POST /api/mvp/event', () => {
  it('returns 400 when sessionId missing', async () => {
    const res = await POST(makeReq({ event: 'banner_click' }))
    expect(res.status).toBe(400)
    expect(logMvpEvent).not.toHaveBeenCalled()
  })

  it('returns 400 when event missing', async () => {
    const res = await POST(makeReq({ sessionId: '3c1527a3-7eb9-44d8-918f-92c9245f4236' }))
    expect(res.status).toBe(400)
  })

  it('returns 400 for disallowed event', async () => {
    const res = await POST(
      makeReq({ sessionId: '3c1527a3-7eb9-44d8-918f-92c9245f4236', event: 'hack_attempt' })
    )
    expect(res.status).toBe(400)
  })

  it('logs event and returns ok', async () => {
    vi.mocked(logMvpEvent).mockResolvedValue(undefined)
    const res = await POST(
      makeReq({
        sessionId: '3c1527a3-7eb9-44d8-918f-92c9245f4236',
        event: 'vote_cast',
        fingerprint: 'fingerprint1',
      })
    )
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.ok).toBe(true)
    expect(logMvpEvent).toHaveBeenCalledWith(
      '3c1527a3-7eb9-44d8-918f-92c9245f4236',
      'vote_cast',
      'fingerprint1'
    )
  })

  it('uses null fingerprint when not provided', async () => {
    vi.mocked(logMvpEvent).mockResolvedValue(undefined)
    await POST(makeReq({ sessionId: '3c1527a3-7eb9-44d8-918f-92c9245f4236', event: 'sheet_open' }))
    expect(logMvpEvent).toHaveBeenCalledWith(
      '3c1527a3-7eb9-44d8-918f-92c9245f4236',
      'sheet_open',
      null
    )
  })

  it('returns 500 on error', async () => {
    vi.mocked(logMvpEvent).mockRejectedValue(new Error('DB error'))
    const res = await POST(
      makeReq({ sessionId: '3c1527a3-7eb9-44d8-918f-92c9245f4236', event: 'banner_click' })
    )
    expect(res.status).toBe(500)
  })
})
