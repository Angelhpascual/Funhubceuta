import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/infrastructure/supabase/adminClient', () => ({ supabaseAdmin: { rpc: vi.fn() } }))

import { supabaseAdmin } from '@/infrastructure/supabase/adminClient'
import { allowRequest } from '../rateLimit'

const from = (ip: string) =>
  new Request('http://localhost', { headers: { 'x-forwarded-for': `${ip}, 10.0.0.1` } })
const rule = (scope: string) => ({ scope, limit: 2, windowSeconds: 60 })

beforeEach(() => {
  vi.resetAllMocks()
})

describe('allowRequest', () => {
  it('follows the shared counter and never sends the raw IP', async () => {
    vi.mocked(supabaseAdmin.rpc).mockResolvedValue({ data: false, error: null } as never)
    expect(await allowRequest(from('1.2.3.4'), rule('a'))).toBe(false)
    const [name, args] = vi.mocked(supabaseAdmin.rpc).mock.calls[0]
    expect(name).toBe('hit_rate_limit')
    expect(args).toMatchObject({ p_limit: 2, p_window_seconds: 60 })
    expect(JSON.stringify(args)).not.toContain('1.2.3.4')
  })

  it('still limits, per client, when the database cannot answer', async () => {
    vi.mocked(supabaseAdmin.rpc).mockResolvedValue({
      data: null,
      error: { message: 'down' },
    } as never)
    const results = []
    for (let i = 0; i < 3; i++) results.push(await allowRequest(from('1.1.1.1'), rule('b')))
    expect(results).toEqual([true, true, false])
    expect(await allowRequest(from('2.2.2.2'), rule('b'))).toBe(true)
  })
})
