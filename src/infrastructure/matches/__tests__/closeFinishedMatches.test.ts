import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/infrastructure/espn/fetchMatchResult', () => ({ fetchEspnMatchResult: vi.fn() }))
vi.mock('@/infrastructure/supabase/AppConfigRepository', () => ({ setConfig: vi.fn() }))

import { fetchEspnMatchResult } from '@/infrastructure/espn/fetchMatchResult'
import { setConfig } from '@/infrastructure/supabase/AppConfigRepository'
import { closeFinishedMatchesFromEspn, persistCeutaForm } from '../closeFinishedMatches'

function makeRepo(
  overrides: Partial<
    Record<'fetchUnfinishedPast' | 'markMatchFinished', ReturnType<typeof vi.fn>>
  > = {}
) {
  return {
    fetchUnfinishedPast: overrides.fetchUnfinishedPast ?? vi.fn().mockResolvedValue([]),
    markMatchFinished: overrides.markMatchFinished ?? vi.fn().mockResolvedValue(undefined),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } as any
}

beforeEach(() => {
  vi.resetAllMocks()
})

describe('closeFinishedMatchesFromEspn', () => {
  it("closes a pending match once ESPN reports it post, computing W/L/D from Ceuta's side", async () => {
    const markMatchFinished = vi.fn().mockResolvedValue(undefined)
    const repo = makeRepo({
      fetchUnfinishedPast: vi.fn().mockResolvedValue([
        {
          espnEventId: '401883179',
          homeTeam: 'Ceuta',
          awayTeam: 'Real Oviedo',
          date: '2026-10-18',
          time: '18:30',
        },
      ]),
      markMatchFinished,
    })
    vi.mocked(fetchEspnMatchResult).mockResolvedValue({
      state: 'post',
      homeTeam: 'Ceuta',
      awayTeam: 'Real Oviedo',
      homeScore: 1,
      awayScore: 2,
      completed: true,
      startDate: '2026-10-18T16:30Z',
    })

    const closed = await closeFinishedMatchesFromEspn(repo)

    expect(markMatchFinished).toHaveBeenCalledWith('401883179', 1, 2, 'L')
    expect(closed).toEqual(['401883179'])
  })

  it('closes the rest when one of them fails', async () => {
    const match = { homeTeam: 'Ceuta', awayTeam: 'Rival', date: '2026-10-18', time: '18:30' }
    const repo = makeRepo({
      fetchUnfinishedPast: vi.fn().mockResolvedValue([
        { ...match, espnEventId: 'a' },
        { ...match, espnEventId: 'b' },
      ]),
    })
    vi.mocked(fetchEspnMatchResult)
      .mockRejectedValueOnce(new Error('timeout'))
      .mockResolvedValueOnce({
        state: 'post',
        homeTeam: 'Ceuta',
        awayTeam: 'Rival',
        homeScore: 1,
        awayScore: 0,
        completed: true,
        startDate: '2026-10-18T16:30Z',
      })
    expect(await closeFinishedMatchesFromEspn(repo)).toEqual(['b'])
  })

  it('skips a match still in progress or with no ESPN data', async () => {
    const markMatchFinished = vi.fn()
    const repo = makeRepo({
      fetchUnfinishedPast: vi
        .fn()
        .mockResolvedValue([{ espnEventId: 'x', homeTeam: 'Ceuta', awayTeam: 'Rival' }]),
      markMatchFinished,
    })
    vi.mocked(fetchEspnMatchResult).mockResolvedValue(null)

    const closed = await closeFinishedMatchesFromEspn(repo)

    expect(markMatchFinished).not.toHaveBeenCalled()
    expect(closed).toEqual([])
  })
})

describe('closeFinishedMatchesFromEspn with unreliable ESPN data', () => {
  const post = {
    state: 'post' as const,
    homeTeam: 'Ceuta',
    awayTeam: 'Eibar',
    homeScore: 0,
    awayScore: 0,
  }

  async function close(
    stored: { date: string; time: string },
    espn: { completed: boolean; startDate: string }
  ) {
    const markMatchFinished = vi.fn()
    const repo = makeRepo({
      fetchUnfinishedPast: vi
        .fn()
        .mockResolvedValue([{ espnEventId: 'x', homeTeam: 'Ceuta', awayTeam: 'Eibar', ...stored }]),
      markMatchFinished,
    })
    vi.mocked(fetchEspnMatchResult).mockResolvedValue({ ...post, ...espn })
    await closeFinishedMatchesFromEspn(repo)
    return markMatchFinished
  }

  it('does not close a match before its stored kickoff, even if ESPN says it ended', async () => {
    const mark = await close(
      { date: '2999-12-19', time: '16:15' },
      { completed: true, startDate: '2026-01-01T15:15Z' }
    )
    expect(mark).not.toHaveBeenCalled()
  })

  it('falls back to the ESPN kickoff when the stored match has no time', async () => {
    const mark = await close(
      { date: '2026-01-01', time: '' },
      { completed: true, startDate: '2999-12-19T15:15Z' }
    )
    expect(mark).not.toHaveBeenCalled()
  })

  it('does not record a postponed match as 0-0 (ESPN reports it as "post" with completed=false)', async () => {
    const mark = await close(
      { date: '2026-01-01', time: '16:15' },
      { completed: false, startDate: '2026-01-01T15:15Z' }
    )
    expect(mark).not.toHaveBeenCalled()
  })
})

describe('persistCeutaForm', () => {
  it('saves a non-empty form', async () => {
    await persistCeutaForm(['W', 'L', 'D'])
    expect(setConfig).toHaveBeenCalledWith('ceuta_form', 'W,L,D')
  })

  it('does nothing for an empty form', async () => {
    await persistCeutaForm([])
    expect(setConfig).not.toHaveBeenCalled()
  })
})
