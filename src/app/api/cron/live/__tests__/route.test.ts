import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))
vi.mock('@/infrastructure/supabase/logCron', () => ({ logCron: vi.fn() }))
vi.mock('@/infrastructure/push/notifyAdmin', () => ({ notifyAdmin: vi.fn() }))
vi.mock('@/infrastructure/cron/auth', () => ({
  verifyCronRequest: vi.fn().mockResolvedValue(true),
  cronUnauthorized: vi.fn(),
}))
vi.mock('@/infrastructure/live/enqueueLiveTick', () => ({ enqueueLiveTick: vi.fn() }))
vi.mock('@/infrastructure/supabase/PushSubscriptionsRepository', () => ({
  getAllSubscriptions: vi.fn().mockResolvedValue([]),
  deleteSubscription: vi.fn(),
}))
vi.mock('@/infrastructure/supabase/AppConfigRepository', () => ({
  getConfig: vi.fn(),
  setConfig: vi.fn(),
  deleteConfig: vi.fn(),
}))
vi.mock('@/lib/fetchWithTimeout', () => ({ fetchWithTimeout: vi.fn() }))
vi.mock('web-push', () => ({
  default: { setVapidDetails: vi.fn(), sendNotification: vi.fn() },
}))
const { markMatchFinished, fetchByEspnId } = vi.hoisted(() => ({
  markMatchFinished: vi.fn().mockResolvedValue(undefined),
  fetchByEspnId: vi.fn(),
}))
vi.mock('@/infrastructure/supabase/MatchesSupabaseRepository', () => ({
  MatchesSupabaseRepository: function () {
    return { markMatchFinished, fetchByEspnId }
  },
}))
vi.mock('@/infrastructure/push/sendPush', () => ({
  sendPush: vi.fn().mockResolvedValue({ sent: 0, total: 0 }),
  sendPushAdminOnly: vi.fn().mockResolvedValue({ sent: 0, total: 0 }),
}))
// Tests drive kickoff via relative offsets from "now" rather than real
// Madrid wall-clock dates — bypass the timezone math and treat the mocked
// `time` field as the full kickoff instant directly.
vi.mock('@/lib/madridTime', () => ({
  madridDateTimeToUtc: (_date: string, time: string) => new Date(time),
}))

import { fetchWithTimeout } from '@/lib/fetchWithTimeout'
import { getConfig, setConfig, deleteConfig } from '@/infrastructure/supabase/AppConfigRepository'
import { getAllSubscriptions } from '@/infrastructure/supabase/PushSubscriptionsRepository'
import { notifyAdmin } from '@/infrastructure/push/notifyAdmin'
import { logCron } from '@/infrastructure/supabase/logCron'
import { enqueueLiveTick } from '@/infrastructure/live/enqueueLiveTick'
import { sendPush, sendPushAdminOnly } from '@/infrastructure/push/sendPush'
import { verifyCronRequest } from '@/infrastructure/cron/auth'
import { GET } from '../route'

function scoreboardResponse(
  state: 'pre' | 'in' | 'post',
  type: Record<string, unknown> = {},
  date = '2026-09-20T18:30Z'
) {
  return new Response(
    JSON.stringify({
      events: [
        {
          id: 'evt1',
          date,
          competitions: [
            {
              status: { type: { state, description: state, ...type } },
              venue: { fullName: 'Alfonso Murube' },
              competitors: [
                { homeAway: 'home', team: { id: '5404', displayName: 'Ceuta' }, score: '2' },
                {
                  homeAway: 'away',
                  team: { id: '95', displayName: 'Real Valladolid' },
                  score: '1',
                },
              ],
            },
          ],
        },
      ],
    }),
    { status: 200 }
  )
}

function summaryResponse() {
  return new Response(JSON.stringify({ plays: [] }), { status: 200 })
}

beforeEach(() => {
  vi.resetAllMocks()
  vi.mocked(getAllSubscriptions).mockResolvedValue([])
  vi.mocked(notifyAdmin).mockResolvedValue({ sent: 1, total: 1 })
  markMatchFinished.mockResolvedValue(undefined)
  // Kickoff "2 hours ago" by default — keeps the corrupt-state guard from
  // downgrading 'in'/'post' scoreboards in tests regardless of the real date.
  fetchByEspnId.mockResolvedValue({
    date: 'unused',
    time: new Date(Date.now() - 2 * 3_600_000).toISOString(),
  })
  vi.mocked(sendPush).mockResolvedValue({ sent: 0, total: 0 })
  vi.mocked(sendPushAdminOnly).mockResolvedValue({ sent: 0, total: 0 })
  vi.mocked(getConfig).mockImplementation(async (key: string) => {
    if (key === 'live_active') return 'true'
    if (key === 'live_activated_at') return new Date(Date.now() - 3_600_000).toISOString()
    if (key === 'live_match_state') {
      return JSON.stringify({
        espnId: 'evt1',
        homeScore: 1,
        awayScore: 1,
        state: 'in',
        eventCount: 0,
      })
    }
    return null
  })
})

function makeReq(testMode = true) {
  return new Request(`http://localhost/api/cron/live${testMode ? '?test=true' : ''}`)
}

describe('GET /api/cron/live — match finished transition', () => {
  it('notifies the admin to open MVP voting when the match transitions to post', async () => {
    vi.mocked(fetchWithTimeout).mockImplementation(async (url: string | URL) => {
      if (String(url).includes('/summary')) return summaryResponse()
      return scoreboardResponse('post')
    })

    const res = await GET(makeReq(false))
    expect(res.status).toBe(200)
    expect(notifyAdmin).toHaveBeenCalledWith(
      '🏁 Partido terminado',
      'Abre la votación MVP cuando tengas los candidatos'
    )
  })

  it('does not notify while the match is still in progress', async () => {
    vi.mocked(fetchWithTimeout).mockImplementation(async (url: string | URL) => {
      if (String(url).includes('/summary')) return summaryResponse()
      return scoreboardResponse('in')
    })

    const res = await GET(makeReq(false))
    expect(res.status).toBe(200)
    expect(notifyAdmin).not.toHaveBeenCalled()
  })

  it('writes the final result to the matches table immediately (regression: results page showed the match as scheduled for a day until the weekly resync)', async () => {
    vi.mocked(fetchWithTimeout).mockImplementation(async (url: string | URL) => {
      if (String(url).includes('/summary')) return summaryResponse()
      return scoreboardResponse('post')
    })

    await GET(makeReq(false))
    expect(markMatchFinished).toHaveBeenCalledWith('evt1', 2, 1, 'W')
  })

  it('does not write to matches while the match is still in progress', async () => {
    vi.mocked(fetchWithTimeout).mockImplementation(async (url: string | URL) => {
      if (String(url).includes('/summary')) return summaryResponse()
      return scoreboardResponse('in')
    })

    await GET(makeReq(false))
    expect(markMatchFinished).not.toHaveBeenCalled()
  })

  it('logs (instead of silently swallowing) a failed notifyAdmin call (regression: used to be .catch(() => {}))', async () => {
    vi.mocked(fetchWithTimeout).mockImplementation(async (url: string | URL) => {
      if (String(url).includes('/summary')) return summaryResponse()
      return scoreboardResponse('post')
    })
    vi.mocked(notifyAdmin).mockRejectedValue(new Error('push service down'))

    const res = await GET(makeReq(false))
    expect(res.status).toBe(200)
    expect(logCron).toHaveBeenCalledWith('live', 'error', 0, {
      stage: 'notifyAdmin',
      error: expect.stringContaining('push service down'),
    })
  })

  it('logs (instead of silently swallowing) a failed markMatchFinished call', async () => {
    vi.mocked(fetchWithTimeout).mockImplementation(async (url: string | URL) => {
      if (String(url).includes('/summary')) return summaryResponse()
      return scoreboardResponse('post')
    })
    markMatchFinished.mockRejectedValue(new Error('db error'))

    const res = await GET(makeReq(false))
    expect(res.status).toBe(200)
    expect(logCron).toHaveBeenCalledWith('live', 'error', 0, {
      stage: 'markMatchFinished',
      error: expect.stringContaining('db error'),
    })
  })
})

describe('GET /api/cron/live — corrupt-state guard (regression: cron/live never had this, unlike /api/live)', () => {
  it('does not treat the match as live if our own DB says kickoff has not happened yet', async () => {
    vi.mocked(fetchWithTimeout).mockImplementation(async (url: string | URL) => {
      if (String(url).includes('/summary')) return summaryResponse()
      return scoreboardResponse('in')
    })
    fetchByEspnId.mockResolvedValue({
      date: 'unused',
      time: new Date(Date.now() + 3_600_000).toISOString(),
    })

    const res = await GET(makeReq())
    const body = await res.json()
    expect(body.match.state).toBe('pre')
  })

  it('does not treat the match as live if kickoff was more than 4 hours ago', async () => {
    vi.mocked(fetchWithTimeout).mockImplementation(async (url: string | URL) => {
      if (String(url).includes('/summary')) return summaryResponse()
      return scoreboardResponse('in')
    })
    fetchByEspnId.mockResolvedValue({
      date: 'unused',
      time: new Date(Date.now() - 5 * 3_600_000).toISOString(),
    })

    const res = await GET(makeReq())
    const body = await res.json()
    expect(body.match.state).toBe('pre')
  })

  it('trusts "in" when kickoff was within the last 4 hours', async () => {
    vi.mocked(fetchWithTimeout).mockImplementation(async (url: string | URL) => {
      if (String(url).includes('/summary')) return summaryResponse()
      return scoreboardResponse('in')
    })
    fetchByEspnId.mockResolvedValue({
      date: 'unused',
      time: new Date(Date.now() - 2 * 3_600_000).toISOString(),
    })

    const res = await GET(makeReq())
    const body = await res.json()
    expect(body.match.state).toBe('in')
  })
})

describe('GET /api/cron/live — incomplete match data', () => {
  function mockEspn(response: () => Response) {
    vi.mocked(fetchWithTimeout).mockImplementation(async (url: string | URL) =>
      String(url).includes('/summary') ? summaryResponse() : response()
    )
  }

  it('keeps tracking a match stored without a kickoff time (regression: an empty time threw on every tick)', async () => {
    fetchByEspnId.mockResolvedValue({ date: '2026-12-19', time: '' })
    mockEspn(() => scoreboardResponse('in', {}, new Date(Date.now() - 3_600_000).toISOString()))
    const body = await (await GET(makeReq(false))).json()
    expect(body.match).toEqual({ state: 'in', score: '2-1' })
  })

  it('uses the ESPN kickoff to reject a corrupt "post" when the stored time is empty', async () => {
    fetchByEspnId.mockResolvedValue({ date: '2026-12-19', time: '' })
    mockEspn(() =>
      scoreboardResponse('post', { completed: true }, new Date(Date.now() + 600_000).toISOString())
    )
    await GET(makeReq(false))
    expect(markMatchFinished).not.toHaveBeenCalled()
    expect(sendPush).not.toHaveBeenCalled()
  })

  it('does not announce or store a result for a postponed match', async () => {
    mockEspn(() => scoreboardResponse('post', { name: 'STATUS_POSTPONED', completed: false }))
    await GET(makeReq(false))
    expect(markMatchFinished).not.toHaveBeenCalled()
    expect(sendPush).not.toHaveBeenCalled()
  })
})

describe('GET /api/cron/live — push environment gate', () => {
  beforeEach(() => {
    // Kickoff transition (pre → in) so a push actually fires
    vi.mocked(getConfig).mockImplementation(async (key: string) => {
      if (key === 'live_match_state') {
        return JSON.stringify({
          espnId: 'evt1',
          homeScore: 0,
          awayScore: 0,
          state: 'pre',
          eventCount: 0,
        })
      }
      if (key === 'live_active') return 'true'
      return null
    })
    vi.mocked(fetchWithTimeout).mockImplementation(async (url: string | URL) => {
      if (String(url).includes('/summary')) return summaryResponse()
      return scoreboardResponse('in')
    })
  })

  it('uses the admin-only test push (not the production one) when testMode is on', async () => {
    await GET(makeReq(true))
    expect(sendPushAdminOnly).toHaveBeenCalled()
    expect(sendPush).not.toHaveBeenCalled()
  })

  it('uses the production-gated push (not the admin-only one) for a real run (regression: local sendPush used to ignore the VERCEL_ENV production gate)', async () => {
    await GET(makeReq(false))
    expect(sendPush).toHaveBeenCalled()
    expect(sendPushAdminOnly).not.toHaveBeenCalled()
  })
})

describe('GET /api/cron/live — max-duration safety guard', () => {
  function configWith(activatedAt: string | null) {
    vi.mocked(getConfig).mockImplementation(async (key: string) => {
      if (key === 'live_active') return 'true'
      if (key === 'live_activated_at') return activatedAt
      if (key === 'live_match_state') {
        return JSON.stringify({
          espnId: 'evt1',
          homeScore: 1,
          awayScore: 1,
          state: 'in',
          eventCount: 0,
        })
      }
      return null
    })
  }

  beforeEach(() => {
    vi.mocked(fetchWithTimeout).mockImplementation(async (url: string | URL) => {
      if (String(url).includes('/summary')) return summaryResponse()
      return scoreboardResponse('in')
    })
  })

  it('shuts live mode down and warns the admin when it has been active for more than 2.5 hours', async () => {
    configWith(new Date(Date.now() - 3 * 3_600_000).toISOString())

    const res = await GET(makeReq(false))
    const body = await res.json()

    expect(body.stoppedBy).toBe('max-duration')
    expect(setConfig).toHaveBeenCalledWith('live_active', 'false')
    expect(deleteConfig).toHaveBeenCalledWith('live_match_state')
    expect(notifyAdmin).toHaveBeenCalledWith(
      '⚠️ Modo directo apagado por seguridad',
      expect.stringContaining('2 horas y media')
    )
    expect(fetchWithTimeout).not.toHaveBeenCalled()
  })

  it('keeps running normally while still inside the 2.5 hour window', async () => {
    configWith(new Date(Date.now() - 1 * 3_600_000).toISOString())

    const res = await GET(makeReq(false))
    const body = await res.json()

    expect(body.stoppedBy).toBeUndefined()
    expect(notifyAdmin).not.toHaveBeenCalled()
    expect(fetchWithTimeout).toHaveBeenCalled()
  })

  it('starts counting from now when live was activated before the guard existed (no activation timestamp)', async () => {
    configWith(null)

    await GET(makeReq(false))

    expect(setConfig).toHaveBeenCalledWith('live_activated_at', expect.any(String))
    expect(notifyAdmin).not.toHaveBeenCalled()
  })

  it('does not apply the guard in test mode', async () => {
    configWith(new Date(Date.now() - 10 * 3_600_000).toISOString())

    const res = await GET(makeReq(true))
    const body = await res.json()

    expect(body.stoppedBy).toBeUndefined()
  })
})

describe('GET /api/cron/live — self-chaining ticks', () => {
  function liveConfig() {
    vi.mocked(getConfig).mockImplementation(async (key: string) => {
      if (key === 'live_active') return 'true'
      if (key === 'live_activated_at') return new Date(Date.now() - 3_600_000).toISOString()
      if (key === 'live_match_state') {
        return JSON.stringify({
          espnId: 'evt1',
          homeScore: 2,
          awayScore: 1,
          state: 'in',
          eventCount: 0,
        })
      }
      return null
    })
  }
  function espn(state: 'pre' | 'in' | 'post') {
    vi.mocked(fetchWithTimeout).mockImplementation(async (url: string | URL) => {
      if (String(url).includes('/summary')) return summaryResponse()
      return scoreboardResponse(state)
    })
  }

  beforeEach(() => {
    vi.mocked(enqueueLiveTick).mockResolvedValue({ enqueued: true })
  })

  it('queues the next tick while the match is in progress', async () => {
    liveConfig()
    espn('in')
    await GET(makeReq(false))
    expect(enqueueLiveTick).toHaveBeenCalledWith(60, undefined)
  })

  it('stops the chain (no next tick) and switches live off when the match ends', async () => {
    liveConfig()
    espn('post')
    await GET(makeReq(false))
    expect(enqueueLiveTick).not.toHaveBeenCalled()
    expect(setConfig).toHaveBeenCalledWith('live_active', 'false')
  })

  it('switches live off even if the match is already post and we never saw it in progress', async () => {
    vi.mocked(getConfig).mockImplementation(async (key: string) => {
      if (key === 'live_active') return 'true'
      if (key === 'live_activated_at') return new Date(Date.now() - 3_600_000).toISOString()
      return null
    })
    espn('post')
    await GET(makeReq(false))
    expect(setConfig).toHaveBeenCalledWith('live_active', 'false')
    expect(enqueueLiveTick).not.toHaveBeenCalled()
    // ...and the final-result push still goes out
    expect(sendPush).toHaveBeenCalledTimes(1)
    expect(vi.mocked(sendPush).mock.calls[0][0]).toMatchObject({ tag: 'fulltime' })
  })

  it('keeps the chain alive when ESPN briefly returns no match', async () => {
    liveConfig()
    vi.mocked(fetchWithTimeout).mockResolvedValue(
      new Response(JSON.stringify({ events: [] }), { status: 200 })
    )
    await GET(makeReq(false))
    expect(enqueueLiveTick).toHaveBeenCalledWith(60, undefined)
  })

  it('does not queue ticks when live is not active', async () => {
    vi.mocked(getConfig).mockResolvedValue(null)
    await GET(makeReq(false))
    expect(enqueueLiveTick).not.toHaveBeenCalled()
  })

  it('warns the admin if the next tick cannot be queued', async () => {
    liveConfig()
    espn('in')
    vi.mocked(enqueueLiveTick).mockRejectedValue(new Error('quota exceeded'))
    const res = await GET(makeReq(false))
    expect(res.status).toBe(200)
    expect(logCron).toHaveBeenCalledWith('live', 'error', 0, {
      stage: 'enqueueNextTick',
      error: expect.stringContaining('quota exceeded'),
    })
    expect(notifyAdmin).toHaveBeenCalled()
  })
})

describe('GET /api/cron/live — two goals in a single poll', () => {
  it('attributes each goal to its own scorer and tags it with its own running score (regression: both got the last scorer and the final-score tag)', async () => {
    vi.mocked(getConfig).mockImplementation(async (key: string) => {
      if (key === 'live_match_state') {
        // Previous poll: Ceuta 0-1. Scoreboard now says 2-1 → two Ceuta goals landed between polls.
        return JSON.stringify({
          espnId: 'evt1',
          homeScore: 0,
          awayScore: 1,
          state: 'in',
          eventCount: 0,
        })
      }
      return null
    })
    vi.mocked(fetchWithTimeout).mockImplementation(async (url: string | URL) => {
      if (String(url).includes('/summary')) {
        return new Response(
          JSON.stringify({
            plays: [
              {
                type: { text: 'Goal' },
                clock: { displayValue: "30'" },
                team: { id: '5404' },
                participants: [{ athlete: { displayName: 'Primer Goleador' } }],
              },
              {
                type: { text: 'Goal' },
                clock: { displayValue: "31'" },
                team: { id: '5404' },
                participants: [{ athlete: { displayName: 'Segundo Goleador' } }],
              },
            ],
          }),
          { status: 200 }
        )
      }
      return scoreboardResponse('in')
    })

    await GET(makeReq(true))

    const calls = vi.mocked(sendPushAdminOnly).mock.calls.map((c) => c[0])
    const goal1 = calls.find((c) => c.tag === 'goal-home-1')
    const goal2 = calls.find((c) => c.tag === 'goal-home-2')
    expect(goal1?.body).toContain('Primer Goleador')
    expect(goal1?.body).toContain('1-1')
    expect(goal2?.body).toContain('Segundo Goleador')
    expect(goal2?.body).toContain('2-1')
  })
})

describe('GET /api/cron/live — retry safety', () => {
  function goalScene(notified: string[]) {
    vi.mocked(getConfig).mockImplementation(async (key: string) => {
      if (key === 'live_match_state') {
        return JSON.stringify({
          espnId: 'evt1',
          homeScore: 1,
          awayScore: 1,
          state: 'in',
          eventCount: 0,
          notified,
        })
      }
      return null
    })
    vi.mocked(fetchWithTimeout).mockImplementation(async (url: string | URL) => {
      if (String(url).includes('/summary')) {
        return new Response(
          JSON.stringify({
            plays: [
              {
                type: { text: 'Goal' },
                clock: { displayValue: "70'" },
                team: { id: '5404' },
                participants: [{ athlete: { displayName: 'Goleador' } }],
              },
            ],
          }),
          { status: 200 }
        )
      }
      return scoreboardResponse('in') // 2-1: one new Ceuta goal vs the stored 1-1
    })
  }

  it('sends the goal push the first time', async () => {
    goalScene([])
    await GET(makeReq(true))
    expect(sendPushAdminOnly).toHaveBeenCalledTimes(1)
    // dedupe set is persisted right after the send
    expect(setConfig).toHaveBeenCalledWith(
      'live_match_state',
      expect.stringContaining('goal-home-2')
    )
  })

  it('does not resend a goal push already recorded as sent (QStash retried the tick)', async () => {
    goalScene(['goal-home-2'])
    await GET(makeReq(true))
    expect(sendPushAdminOnly).not.toHaveBeenCalled()
  })
})

describe('GET /api/cron/live — chain robustness (review fixes)', () => {
  function active(
    extra: Record<string, string | null> = {},
    state: object = { espnId: 'evt1', homeScore: 2, awayScore: 1, state: 'in', eventCount: 0 }
  ) {
    vi.mocked(getConfig).mockImplementation(async (key: string) => {
      if (key in extra) return extra[key]
      if (key === 'live_active') return 'true'
      if (key === 'live_activated_at') return new Date(Date.now() - 3_600_000).toISOString()
      if (key === 'live_match_state') return JSON.stringify(state)
      return null
    })
  }
  function espn(state: 'pre' | 'in' | 'post') {
    vi.mocked(fetchWithTimeout).mockImplementation(async (url: string | URL) => {
      if (String(url).includes('/summary')) return summaryResponse()
      return scoreboardResponse(state)
    })
  }
  const post = (chain?: string) =>
    import('../route').then(({ POST }) =>
      POST(
        new Request('http://localhost/api/cron/live', {
          method: 'POST',
          body: JSON.stringify(chain ? { chain } : {}),
        })
      )
    )

  beforeEach(() => {
    vi.mocked(enqueueLiveTick).mockResolvedValue({ enqueued: true })
    vi.mocked(verifyCronRequest).mockResolvedValue(true)
  })

  it('still queues the next tick and answers 200 when ESPN throws', async () => {
    active()
    vi.mocked(fetchWithTimeout).mockRejectedValue(new Error('timeout'))
    const res = await GET(makeReq(false))
    expect(res.status).toBe(200)
    expect(enqueueLiveTick).toHaveBeenCalledWith(60, undefined)
    expect(logCron).toHaveBeenCalledWith('live', 'error', expect.any(Number), {
      error: expect.stringContaining('timeout'),
    })
  })

  it('does not queue a tick after an error if live was switched off meanwhile', async () => {
    active()
    // On when the tick starts, switched off (admin DELETE) by the time it fails.
    let reads = 0
    vi.mocked(getConfig).mockImplementation(async (key: string) => {
      if (key === 'live_active') return ++reads === 1 ? 'true' : 'false'
      if (key === 'live_activated_at') return new Date(Date.now() - 3_600_000).toISOString()
      return null
    })
    vi.mocked(fetchWithTimeout).mockRejectedValue(new Error('timeout'))
    await expect(GET(makeReq(false))).rejects.toThrow('timeout')
    expect(enqueueLiveTick).not.toHaveBeenCalled()
  })

  it('drops a tick from a superseded chain without queuing another', async () => {
    active({ live_chain_id: 'new-chain' })
    espn('in')
    await post('old-chain')
    expect(sendPush).not.toHaveBeenCalled()
    expect(enqueueLiveTick).not.toHaveBeenCalled()
  })

  it('keeps the chain id when queuing the next tick', async () => {
    active({ live_chain_id: 'c1' })
    espn('in')
    await post('c1')
    expect(enqueueLiveTick).toHaveBeenCalledWith(60, 'c1')
  })

  it('sends the kickoff push when the stored state is a finished previous match', async () => {
    active({}, { espnId: 'previous', homeScore: 3, awayScore: 0, state: 'post', eventCount: 9 })
    espn('in')
    await GET(makeReq(false))
    expect(vi.mocked(sendPush).mock.calls.map((c) => c[0].tag)).toContain('kickoff')
  })

  it('notifies again when a goal disallowed by VAR is scored again', async () => {
    active(
      {},
      {
        espnId: 'evt1',
        homeScore: 3,
        awayScore: 1,
        state: 'in',
        eventCount: 0,
        notified: ['kickoff', 'goal-home-3'],
      }
    )
    espn('in') // scoreboard says 2-1: the third goal was annulled, 3-1 notified key must be forgotten
    await GET(makeReq(false))
    const saved = vi
      .mocked(setConfig)
      .mock.calls.filter((c) => c[0] === 'live_match_state')
      .at(-1)![1]
    expect(JSON.parse(saved).notified).not.toContain('goal-home-3')
  })

  it('does not reset the event count when /summary is unreadable', async () => {
    active({}, { espnId: 'evt1', homeScore: 2, awayScore: 1, state: 'in', eventCount: 4 })
    vi.mocked(fetchWithTimeout).mockImplementation(async (url: string | URL) =>
      String(url).includes('/summary')
        ? new Response('{}', { status: 500 })
        : scoreboardResponse('in')
    )
    await GET(makeReq(false))
    const saved = vi
      .mocked(setConfig)
      .mock.calls.filter((c) => c[0] === 'live_match_state')
      .at(-1)![1]
    expect(JSON.parse(saved).eventCount).toBe(4)
  })

  it('does not queue a follow-up tick for a manual POST without a chain id', async () => {
    active({ live_chain_id: 'c1' })
    espn('in')
    await post()
    expect(enqueueLiveTick).not.toHaveBeenCalled()
  })

  it('alerts the admin on the third consecutive failure, and only then', async () => {
    const run = async (streakBefore: string | null) => {
      vi.mocked(notifyAdmin).mockClear()
      active({ live_error_streak: streakBefore })
      vi.mocked(fetchWithTimeout).mockRejectedValue(new Error('espn down'))
      await GET(makeReq(false))
    }
    await run('1')
    expect(notifyAdmin).not.toHaveBeenCalled()
    await run('2')
    expect(notifyAdmin).toHaveBeenCalledWith(
      '⚠️ El directo falla en cada minuto',
      expect.any(String)
    )
    expect(setConfig).toHaveBeenCalledWith('live_error_streak', '3')
  })

  it('clears the failure streak after a good tick', async () => {
    active({ live_error_streak: '2' })
    espn('in')
    await GET(makeReq(false))
    expect(deleteConfig).toHaveBeenCalledWith('live_error_streak')
  })

  it('still reads the chain id when auth consumes the request body (QStash signature check)', async () => {
    vi.mocked(verifyCronRequest).mockImplementation(async (req: Request) => {
      await req.text()
      return true
    })
    active({ live_chain_id: 'c1' })
    espn('in')
    await post('c1')
    expect(enqueueLiveTick).toHaveBeenCalledWith(60, 'c1')
  })

  it('test mode on a finished match sends the push but does not stop live or mark the match finished', async () => {
    active()
    espn('post')
    await GET(makeReq(true))
    expect(sendPushAdminOnly).toHaveBeenCalled()
    expect(setConfig).not.toHaveBeenCalledWith('live_active', 'false')
    expect(markMatchFinished).not.toHaveBeenCalled()
  })
})
