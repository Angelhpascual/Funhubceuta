import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/infrastructure/supabase/MvpRepository', () => ({
  getActiveMvpSession: vi.fn(),
  castMvpVote: vi.fn(),
}))
vi.mock('@/infrastructure/security/rateLimit', () => ({
  allowRequest: vi.fn(),
  tooManyRequests: () => new Response('{}', { status: 429 }),
}))

import { allowRequest } from '@/infrastructure/security/rateLimit'
import { getActiveMvpSession, castMvpVote } from '@/infrastructure/supabase/MvpRepository'
import { POST } from '../route'

beforeEach(() => {
  vi.resetAllMocks()
  vi.mocked(allowRequest).mockResolvedValue(true)
})

let ipCounter = 0
function makeReq(body: unknown) {
  // Unique IP per request to avoid rate-limit interference between tests
  const ip = `10.0.0.${++ipCounter}`
  return new Request('http://localhost/api/mvp/vote', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-forwarded-for': ip },
    body: JSON.stringify(body),
  })
}

describe('POST /api/mvp/vote', () => {
  it('returns 400 when missing fields', async () => {
    const res = await POST(makeReq({ sessionId: 's1' }))
    expect(res.status).toBe(400)
  })

  it('returns 400 when session not active', async () => {
    vi.mocked(getActiveMvpSession).mockResolvedValue(null)
    const res = await POST(
      makeReq({ sessionId: 's1', candidateId: 'c1', fingerprint: 'fingerprint1' })
    )
    expect(res.status).toBe(400)
  })

  it('returns 400 when session id does not match', async () => {
    vi.mocked(getActiveMvpSession).mockResolvedValue({
      id: 'other',
      status: 'open',
      candidates: [{ id: 'c1' }, { id: 'c2' }],
    } as never)
    const res = await POST(
      makeReq({ sessionId: 's1', candidateId: 'c1', fingerprint: 'fingerprint1' })
    )
    expect(res.status).toBe(400)
  })

  it('returns 400 when session not open', async () => {
    vi.mocked(getActiveMvpSession).mockResolvedValue({ id: 's1', status: 'closed' } as never)
    const res = await POST(
      makeReq({ sessionId: 's1', candidateId: 'c1', fingerprint: 'fingerprint1' })
    )
    expect(res.status).toBe(400)
  })

  it('casts vote and returns ok (first vote)', async () => {
    vi.mocked(getActiveMvpSession).mockResolvedValue({
      id: 's1',
      status: 'open',
      candidates: [{ id: 'c1' }, { id: 'c2' }],
    } as never)
    vi.mocked(castMvpVote).mockResolvedValue({ error: null })
    const res = await POST(
      makeReq({ sessionId: 's1', candidateId: 'c1', fingerprint: 'fingerprint1' })
    )
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ ok: true })
    expect(castMvpVote).toHaveBeenCalledWith('s1', 'c1', 'fingerprint1')
  })

  it('allows changing an existing vote (upsert overwrites candidate)', async () => {
    vi.mocked(getActiveMvpSession).mockResolvedValue({
      id: 's1',
      status: 'open',
      candidates: [{ id: 'c1' }, { id: 'c2' }],
    } as never)
    vi.mocked(castMvpVote).mockResolvedValue({ error: null })
    // Same fingerprint, different candidate — must NOT be blocked
    const res = await POST(
      makeReq({ sessionId: 's1', candidateId: 'c2', fingerprint: 'fingerprint1' })
    )
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ ok: true })
    expect(castMvpVote).toHaveBeenCalledWith('s1', 'c2', 'fingerprint1')
  })

  it('returns 500 on DB error', async () => {
    vi.mocked(getActiveMvpSession).mockResolvedValue({
      id: 's1',
      status: 'open',
      candidates: [{ id: 'c1' }, { id: 'c2' }],
    } as never)
    vi.mocked(castMvpVote).mockResolvedValue({ error: { code: '99999', message: 'fail' } } as never)
    const res = await POST(
      makeReq({ sessionId: 's1', candidateId: 'c1', fingerprint: 'fingerprint1' })
    )
    expect(res.status).toBe(500)
  })

  it('rejects a player who is not in the vote', async () => {
    vi.mocked(getActiveMvpSession).mockResolvedValue({
      id: 's1',
      status: 'open',
      candidates: [{ id: 'c1' }],
    } as never)
    const res = await POST(
      makeReq({ sessionId: 's1', candidateId: 'nobody', fingerprint: 'fingerprint1' })
    )
    expect(res.status).toBe(400)
    expect(castMvpVote).not.toHaveBeenCalled()
  })

  it('returns 429 over the daily limit even when the per-minute one allows it', async () => {
    vi.mocked(allowRequest).mockImplementation(async (_req, { scope }) => scope !== 'mvp-vote-day')
    const res = await POST(
      makeReq({ sessionId: 's1', candidateId: 'c1', fingerprint: 'fingerprint1' })
    )
    expect(res.status).toBe(429)
  })
})
