import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

vi.mock('@/infrastructure/supabase/AppConfigRepository', () => ({ getConfig: vi.fn() }))

import { getConfig } from '@/infrastructure/supabase/AppConfigRepository'
import { GET } from '../route'

function mockConfig(values: Record<string, string | null>) {
  vi.mocked(getConfig).mockImplementation(async (key: string) => values[key] ?? null)
}

beforeEach(() => {
  vi.resetAllMocks()
})
afterEach(() => {
  vi.unstubAllEnvs()
})

describe('GET /api/nav-slot', () => {
  it('tells an anonymous visitor that a match is live (regression: fans read this from an admin-only route and never saw the Live tab)', async () => {
    mockConfig({ live_active: 'true', mercado_active: 'false' })
    const res = await GET()
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ liveActive: true, mercadoActive: false })
  })

  it('exposes only the two flags', async () => {
    mockConfig({ live_active: 'false', mercado_active: 'true', live_qstash_schedule_id: 'secret' })
    expect(await (await GET()).json()).toEqual({ liveActive: false, mercadoActive: true })
  })

  it('is edge-cached only in production', async () => {
    mockConfig({})
    vi.stubEnv('VERCEL_ENV', 'production')
    expect((await GET()).headers.get('Cache-Control')).toContain('s-maxage')
    vi.stubEnv('VERCEL_ENV', 'preview')
    expect((await GET()).headers.get('Cache-Control')).toBe('no-store')
  })
})
