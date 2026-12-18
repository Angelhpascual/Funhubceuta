import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

vi.mock('../adminClient', () => {
  const from = vi.fn()
  return { supabaseAdmin: { from, __from: from } }
})

import { supabaseAdmin } from '../adminClient'
import { getConfig, setConfig, deleteConfig } from '../AppConfigRepository'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const mockFrom: ReturnType<typeof vi.fn> = (supabaseAdmin as any).__from

beforeEach(() => {
  vi.resetAllMocks()
  vi.stubEnv('VERCEL_ENV', 'production')
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://example.supabase.co')
})
afterEach(() => {
  vi.unstubAllEnvs()
})

describe('AppConfigRepository', () => {
  describe('getConfig', () => {
    it('returns value when key exists', async () => {
      const chain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        maybeSingle: vi.fn().mockResolvedValue({ data: { value: 'W,W,L' }, error: null }),
      }
      mockFrom.mockReturnValue(chain)
      expect(await getConfig('ceuta_form')).toBe('W,W,L')
    })

    it('returns null when key not found', async () => {
      const chain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
      }
      mockFrom.mockReturnValue(chain)
      expect(await getConfig('missing_key')).toBeNull()
    })
  })

  describe('setConfig', () => {
    it('upserts key-value with onConflict key', async () => {
      const chain = { upsert: vi.fn().mockResolvedValue({}) }
      mockFrom.mockReturnValue(chain)
      await setConfig('ceuta_form', 'W,D,L')
      expect(mockFrom).toHaveBeenCalledWith('app_config')
      expect(chain.upsert).toHaveBeenCalledWith(
        expect.objectContaining({ key: 'ceuta_form', value: 'W,D,L' }),
        { onConflict: 'key' }
      )
    })
  })

  describe('deleteConfig', () => {
    it('deletes the given key', async () => {
      const chain = { delete: vi.fn().mockReturnThis(), eq: vi.fn().mockResolvedValue({}) }
      mockFrom.mockReturnValue(chain)
      await deleteConfig('old_key')
      expect(mockFrom).toHaveBeenCalledWith('app_config')
      expect(chain.delete).toHaveBeenCalled()
      expect(chain.eq).toHaveBeenCalledWith('key', 'old_key')
    })
  })

  describe('without a database', () => {
    it('outside production answers "not set" and never connects', async () => {
      vi.stubEnv('VERCEL_ENV', 'preview')
      vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '')
      expect(await getConfig('live_active')).toBeNull()
      expect(mockFrom).not.toHaveBeenCalled()
    })

    it('in production still surfaces the error', async () => {
      vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '')
      mockFrom.mockReturnValue({
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        maybeSingle: vi.fn().mockResolvedValue({ data: null, error: { message: 'fetch failed' } }),
      })
      await expect(getConfig('live_active')).rejects.toThrow('fetch failed')
    })
  })

  describe('when the database fails', () => {
    it('throws instead of answering "not set" (the live cron would resend the kickoff push)', async () => {
      const error = { message: 'timeout' }
      mockFrom.mockReturnValue({
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        maybeSingle: vi.fn().mockResolvedValue({ data: null, error }),
        upsert: vi.fn().mockResolvedValue({ error }),
      })
      await expect(getConfig('live_match_state')).rejects.toThrow('timeout')
      await expect(setConfig('live_match_state', 'x')).rejects.toThrow('timeout')
    })
  })

  describe('outside production', () => {
    const maybeSingle = vi.fn()
    const eq = vi.fn()
    const upsert = vi.fn()
    beforeEach(() => {
      vi.stubEnv('VERCEL_ENV', 'preview')
      maybeSingle.mockResolvedValue({ data: null, error: null })
      eq.mockReturnValue({ maybeSingle })
      upsert.mockResolvedValue({})
      mockFrom.mockReturnValue({ select: () => ({ eq }), upsert })
    })

    it('never touches the live switch that real fans see', async () => {
      await setConfig('live_active', 'true')
      expect(upsert.mock.calls[0][0].key).toBe('dev:live_active')
      await getConfig('live_active')
      expect(eq.mock.calls.map((c) => c[1])).toEqual(['dev:live_active'])
    })

    it('falls back to the shared value for plain data', async () => {
      await getConfig('ceuta_form')
      expect(eq.mock.calls.map((c) => c[1])).toEqual(['dev:ceuta_form', 'ceuta_form'])
    })
  })
})
