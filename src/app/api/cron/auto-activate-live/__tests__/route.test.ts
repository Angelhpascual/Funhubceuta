import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

vi.mock('@/infrastructure/supabase/logCron', () => ({ logCron: vi.fn() }))
vi.mock('@/infrastructure/supabase/AppConfigRepository', () => ({ getConfig: vi.fn() }))
vi.mock('@/lib/fetchWithTimeout', () => ({ fetchWithTimeout: vi.fn() }))
vi.mock('@/infrastructure/cron/runCron', () => ({ alertCronProblem: vi.fn() }))
vi.mock('@/infrastructure/live/activateLive', () => ({ activateLive: vi.fn() }))
vi.mock('@/infrastructure/live/enqueueLiveTick', () => ({ enqueueLiveTick: vi.fn() }))
vi.mock('@/infrastructure/supabase/MatchesSupabaseRepository', () => {
  const getNextMatch = vi.fn()
  return {
    MatchesSupabaseRepository: class {
      getNextMatch = getNextMatch
      static __getNextMatch = getNextMatch
    },
  }
})

import { fetchWithTimeout } from '@/lib/fetchWithTimeout'
import { alertCronProblem } from '@/infrastructure/cron/runCron'
import { getConfig } from '@/infrastructure/supabase/AppConfigRepository'
import { activateLive } from '@/infrastructure/live/activateLive'
import { enqueueLiveTick } from '@/infrastructure/live/enqueueLiveTick'
import { MatchesSupabaseRepository } from '@/infrastructure/supabase/MatchesSupabaseRepository'
import { POST } from '../route'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const mockGetNextMatch: ReturnType<typeof vi.fn> = (MatchesSupabaseRepository as any).__getNextMatch

function makeReq() {
  return new Request('http://localhost/api/cron/auto-activate-live?test=true&secret=test-secret', {
    method: 'POST',
  })
}

function makeMatch(overrides: Record<string, unknown> = {}) {
  return {
    homeTeam: 'Ceuta',
    awayTeam: 'Real Valladolid',
    date: '2026-09-20',
    time: '18:30',
    weekday: 'Domingo',
    isHome: true,
    ticketsUrl: null,
    espnEventId: null,
    ...overrides,
  }
}

beforeEach(() => {
  vi.resetAllMocks()
  process.env.TEST_SECRET = 'test-secret'
  vi.mocked(getConfig).mockResolvedValue(null)
  vi.mocked(activateLive).mockResolvedValue({ ok: true, scheduleId: 'sch_123' })
  vi.mocked(fetchWithTimeout).mockResolvedValue(
    new Response(JSON.stringify({ events: [] }), { status: 200 })
  )
})

function espnEvent(state: 'pre' | 'in' | 'post', startDate: string) {
  return new Response(
    JSON.stringify({
      events: [
        {
          id: 'e1',
          date: startDate,
          competitions: [
            {
              status: { type: { state, description: state } },
              venue: { fullName: 'Los Cármenes' },
              competitors: [
                { homeAway: 'home', team: { id: '1', displayName: 'Granada' }, score: '0' },
                { homeAway: 'away', team: { id: '5404', displayName: 'Ceuta' }, score: '0' },
              ],
            },
          ],
        },
      ],
    }),
    { status: 200 }
  )
}

afterEach(() => {
  vi.useRealTimers()
})

describe('POST /api/cron/auto-activate-live', () => {
  it('skips when live is already active and its tick chain is healthy', async () => {
    vi.mocked(getConfig).mockImplementation(async (key: string) =>
      key === 'live_active' ? 'true' : key === 'live_last_tick' ? new Date().toISOString() : null
    )
    const res = await POST(makeReq())
    const body = await res.json()
    expect(body.skipped).toBe('already-active')
    expect(activateLive).not.toHaveBeenCalled()
    expect(enqueueLiveTick).not.toHaveBeenCalled()
  })

  it('restarts the tick chain when live is active but the last tick is stale (watchdog)', async () => {
    vi.mocked(getConfig).mockImplementation(async (key: string) =>
      key === 'live_active'
        ? 'true'
        : key === 'live_last_tick'
          ? new Date(Date.now() - 10 * 60_000).toISOString()
          : null
    )
    const res = await POST(makeReq())
    const body = await res.json()
    expect(body.restartedTick).toBe(true)
    expect(enqueueLiveTick).toHaveBeenCalledWith(0)
    expect(activateLive).not.toHaveBeenCalled()
  })

  it('skips when there is no upcoming match', async () => {
    mockGetNextMatch.mockResolvedValue(null)
    const res = await POST(makeReq())
    const body = await res.json()
    expect(body.skipped).toBe('no-upcoming-match')
    expect(activateLive).not.toHaveBeenCalled()
  })

  it('activates when kickoff is within the pre-match window (CEST, UTC+2)', async () => {
    // 2026-09-20 18:30 Madrid local (CEST) = 16:30 UTC. Set "now" 10 min before.
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-09-20T16:20:00Z'))
    mockGetNextMatch.mockResolvedValue(makeMatch({ date: '2026-09-20', time: '18:30' }))

    const res = await POST(makeReq())
    const body = await res.json()

    expect(activateLive).toHaveBeenCalledTimes(1)
    expect(body.activated).toBe(true)
    expect(body.scheduleId).toBe('sch_123')
  })

  it('does not activate when kickoff is hours away', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-09-20T10:00:00Z'))
    mockGetNextMatch.mockResolvedValue(makeMatch({ date: '2026-09-20', time: '18:30' }))

    const res = await POST(makeReq())
    const body = await res.json()

    expect(activateLive).not.toHaveBeenCalled()
    expect(body.skipped).toBe('outside-window')
  })

  it('does not activate long after kickoff (safety window expired)', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-09-20T20:00:00Z')) // kickoff (16:30Z) + 3h30
    mockGetNextMatch.mockResolvedValue(makeMatch({ date: '2026-09-20', time: '18:30' }))

    const res = await POST(makeReq())
    const body = await res.json()

    expect(activateLive).not.toHaveBeenCalled()
    expect(body.skipped).toBe('outside-window')
  })

  it('returns 401 with a wrong test secret', async () => {
    const req = new Request('http://localhost/api/cron/auto-activate-live?test=true&secret=wrong', {
      method: 'POST',
    })
    const res = await POST(req)
    expect(res.status).toBe(401)
  })

  describe('when the DB fixture is missing or unusable (regression: 29-Nov Granada–Ceuta never activated)', () => {
    it('activates from ESPN when the DB has no upcoming match but ESPN shows one about to start', async () => {
      mockGetNextMatch.mockResolvedValue(null)
      vi.mocked(fetchWithTimeout).mockResolvedValue(
        espnEvent('pre', new Date(Date.now() + 5 * 60_000).toISOString())
      )
      const body = await (await POST(makeReq())).json()
      expect(body.activated).toBe(true)
      expect(body.source).toBe('espn')
      expect(activateLive).toHaveBeenCalled()
    })

    it('activates from ESPN when the DB match has no kickoff time (empty string)', async () => {
      mockGetNextMatch.mockResolvedValue(makeMatch({ time: '' }))
      vi.mocked(fetchWithTimeout).mockResolvedValue(
        espnEvent('pre', new Date(Date.now() + 10 * 60_000).toISOString())
      )
      const body = await (await POST(makeReq())).json()
      expect(body.activated).toBe(true)
      expect(body.source).toBe('espn')
    })

    it('activates when ESPN already reports the match in progress', async () => {
      mockGetNextMatch.mockResolvedValue(null)
      vi.mocked(fetchWithTimeout).mockResolvedValue(
        espnEvent('in', new Date(Date.now() - 30 * 60_000).toISOString())
      )
      expect((await (await POST(makeReq())).json()).activated).toBe(true)
    })

    it('does not activate for an ESPN match that is still far away, and alerts about the missing fixture', async () => {
      mockGetNextMatch.mockResolvedValue(null)
      vi.mocked(fetchWithTimeout).mockResolvedValue(
        espnEvent('pre', new Date(Date.now() + 5 * 3_600_000).toISOString())
      )
      const body = await (await POST(makeReq())).json()
      expect(body.skipped).toBe('no-upcoming-match')
      expect(activateLive).not.toHaveBeenCalled()
      expect(alertCronProblem).toHaveBeenCalledWith(
        'auto-activate-live',
        'empty',
        expect.any(String)
      )
    })

    it('survives ESPN failing', async () => {
      mockGetNextMatch.mockResolvedValue(null)
      vi.mocked(fetchWithTimeout).mockRejectedValue(new Error('timeout'))
      const res = await POST(makeReq())
      expect(res.status).toBe(200)
      expect(activateLive).not.toHaveBeenCalled()
    })

    it('alerts immediately when ESPN knows a kickoff inside the activation window but its own state never confirmed activation (regression: 29-Nov Granada–Ceuta failed silently with no alert at all)', async () => {
      mockGetNextMatch.mockResolvedValue(null)
      // ESPN found the event (kickoff 5 min ago, inside the window) but reports
      // 'post' — e.g. a team-match mismatch or a corrupt status — so the
      // activation check above never fires.
      vi.mocked(fetchWithTimeout).mockResolvedValue(
        espnEvent('post', new Date(Date.now() - 5 * 60_000).toISOString())
      )

      const body = await (await POST(makeReq())).json()

      expect(activateLive).not.toHaveBeenCalled()
      expect(alertCronProblem).toHaveBeenCalledWith(
        'auto-activate-live',
        'error',
        expect.stringContaining('no se activó cerca del inicio del partido')
      )
      expect(body.skipped).toBe('no-upcoming-match')
    })
  })
})
