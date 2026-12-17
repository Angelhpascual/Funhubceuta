import { describe, it, expect } from 'vitest'
import { getKickoffPhase, formatKickoff } from '../kickoffPhase'

// Ceuta-Eibar: Saturday 19 Dec 2026, 16:15 in Madrid (UTC+1)
const KICKOFF = '2026-12-19T15:15Z'

describe('getKickoffPhase', () => {
  it('is "upcoming" two days before (regression: /live said the match was about to start)', () => {
    expect(getKickoffPhase(KICKOFF, new Date('2026-12-17T12:00:00Z'))).toBe('upcoming')
  })

  it('switches to "matchday" at midnight in Madrid, not in UTC', () => {
    expect(getKickoffPhase(KICKOFF, new Date('2026-12-18T22:59:00Z'))).toBe('upcoming')
    expect(getKickoffPhase(KICKOFF, new Date('2026-12-18T23:01:00Z'))).toBe('matchday')
  })

  it('is "imminent" from one hour before kickoff', () => {
    expect(getKickoffPhase(KICKOFF, new Date('2026-12-19T14:14:00Z'))).toBe('matchday')
    expect(getKickoffPhase(KICKOFF, new Date('2026-12-19T14:15:00Z'))).toBe('imminent')
  })

  it('stays "imminent" when kickoff passed but the match is not live yet', () => {
    expect(getKickoffPhase(KICKOFF, new Date('2026-12-19T15:20:00Z'))).toBe('imminent')
  })

  it('falls back to "imminent" without a valid date', () => {
    expect(getKickoffPhase('')).toBe('imminent')
    expect(getKickoffPhase(undefined)).toBe('imminent')
  })
})

describe('formatKickoff', () => {
  it('shows day and time in Madrid', () => {
    expect(formatKickoff(KICKOFF)).toBe('sábado, 19 de diciembre · 16:15')
  })

  it('returns an empty string without a valid date', () => {
    expect(formatKickoff('')).toBe('')
  })
})
