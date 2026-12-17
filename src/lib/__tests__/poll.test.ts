import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { poll } from '../poll'

let page: EventTarget & { hidden: boolean }

beforeEach(() => {
  vi.useFakeTimers()
  page = Object.assign(new EventTarget(), { hidden: false })
  vi.stubGlobal('document', page)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('poll', () => {
  it('stops asking in the background and catches up on return', () => {
    const task = vi.fn()
    const stop = poll(task, 60_000)
    expect(task).toHaveBeenCalledTimes(1)

    page.hidden = true
    vi.advanceTimersByTime(600_000)
    expect(task).toHaveBeenCalledTimes(1)

    page.hidden = false
    page.dispatchEvent(new Event('visibilitychange'))
    expect(task).toHaveBeenCalledTimes(2)

    stop()
    vi.advanceTimersByTime(600_000)
    expect(task).toHaveBeenCalledTimes(2)
  })

  it('does not repeat the request when the app is left for a moment', () => {
    const task = vi.fn()
    const stop = poll(task, 60_000)
    vi.advanceTimersByTime(5_000)
    page.dispatchEvent(new Event('visibilitychange'))
    expect(task).toHaveBeenCalledTimes(1)
    stop()
  })
})
