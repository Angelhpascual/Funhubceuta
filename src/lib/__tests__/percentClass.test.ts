import { describe, it, expect } from 'vitest'
import { readFileSync } from 'fs'
import { resolve } from 'path'
import { widthPercent, heightPercent } from '../percentClass'

describe('percentClass', () => {
  it('rounds to a whole percent', () => {
    expect(widthPercent(37.4)).toBe('w-[37%]')
    expect(heightPercent(62.5)).toBe('h-[63%]')
  })

  it('keeps the value between 0 and 100', () => {
    expect(widthPercent(-5)).toBe('w-[0%]')
    expect(widthPercent(140)).toBe('w-[100%]')
  })

  it('treats a missing value as empty instead of breaking the class', () => {
    expect(widthPercent(NaN)).toBe('w-[0%]')
    expect(widthPercent(Infinity)).toBe('w-[0%]')
  })

  it('has every class it can return declared for Tailwind', () => {
    const css = readFileSync(resolve(__dirname, '../../app/globals.css'), 'utf8')
    expect(css).toContain('@source inline("w-[{0..100}%]")')
    expect(css).toContain('@source inline("h-[{0..100}%]")')
  })
})
