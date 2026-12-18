import { describe, it, expect, vi, beforeEach } from 'vitest'
import { loadNavSlot } from '../useNavSlot'

beforeEach(() => {
  vi.restoreAllMocks()
})

function mockFetch(body: unknown, status = 200) {
  return vi
    .spyOn(global, 'fetch')
    .mockImplementation(async () => new Response(JSON.stringify(body), { status }))
}

describe('loadNavSlot', () => {
  it('reads the public endpoint, never an admin one', async () => {
    const fetchMock = mockFetch({ liveActive: true, mercadoActive: false })
    expect(await loadNavSlot()).toEqual({ liveActive: true, tiendaActive: true })
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual(['/api/nav-slot'])
  })

  it('shares one request between components that mount together', async () => {
    const fetchMock = mockFetch({ liveActive: false, mercadoActive: true })
    await Promise.all([loadNavSlot(), loadNavSlot(), loadNavSlot()])
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('returns null on failure, so an error is not mistaken for "no live match"', async () => {
    mockFetch({ error: 'x' }, 500)
    expect(await loadNavSlot()).toBeNull()
    vi.spyOn(global, 'fetch').mockRejectedValue(new Error('offline'))
    expect(await loadNavSlot()).toBeNull()
  })

  it('bypasses the edge cache when the admin changes the setting', async () => {
    const fetchMock = mockFetch({ liveActive: true, mercadoActive: false })
    await loadNavSlot(true)
    expect(String(fetchMock.mock.calls[0][0])).toMatch(/^\/api\/nav-slot\?t=\d+$/)
  })
})
