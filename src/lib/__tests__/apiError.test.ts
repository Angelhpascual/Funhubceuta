import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { apiError, withApi } from '../apiError'

const GENERIC = 'Error interno. Inténtalo de nuevo.'
let errorLog: ReturnType<typeof vi.spyOn>

beforeEach(() => {
  errorLog = vi.spyOn(console, 'error').mockImplementation(() => {})
})
afterEach(() => {
  errorLog.mockRestore()
})

describe('apiError', () => {
  it('returns 500 with a generic message, so internal details never reach the client', async () => {
    const err = new Error('relation "matches" does not exist')
    const res = apiError(err)
    expect(res.status).toBe(500)
    expect((await res.json()).error).toBe(GENERIC)
    expect(errorLog).toHaveBeenCalledWith('[api]', err)
  })

  it('hides and logs Supabase error objects too', async () => {
    const err = { message: 'permission denied', code: '42501', details: null, hint: null }
    const res = apiError(err)
    expect((await res.json()).error).toBe(GENERIC)
    expect(errorLog).toHaveBeenCalledWith('[api]', err)
  })

  it('withApi turns a thrown error into the same response', async () => {
    const res = await withApi(async () => {
      throw new Error('secret detail')
    })()
    expect(res.status).toBe(500)
    expect((await res.json()).error).toBe(GENERIC)
  })
})
