import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const css = readFileSync(join(process.cwd(), 'src/app/globals.css'), 'utf8')

describe('globals.css', () => {
  // Unlayered rules beat every Tailwind utility, so an unlayered `button` reset
  // silently cancels text-*, bg-* and border-* on all buttons.
  it('keeps the button reset inside @layer base', () => {
    expect(css).not.toMatch(/^button\s*\{/m)
    expect(css).toMatch(/@layer base \{\s*button\s*\{/)
  })
})
