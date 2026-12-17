import { describe, it, expect } from 'vitest'
import { weekdayOf } from '../weekday'

describe('weekdayOf', () => {
  it('names the calendar day regardless of the server timezone', () => {
    expect(weekdayOf('2026-12-19')).toBe('Sábado')
    expect(weekdayOf('2026-12-20')).toBe('Domingo')
  })
})
