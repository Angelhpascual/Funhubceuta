import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/infrastructure/admin/auth', () => ({
  checkAdminAuth: vi.fn(),
  unauthorizedResponse: vi.fn(
    () => new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 })
  ),
}))
vi.mock('@/infrastructure/push/sendPush', () => ({ sendPush: vi.fn() }))

import { sendPush } from '@/infrastructure/push/sendPush'
import { checkAdminAuth } from '@/infrastructure/admin/auth'
import { POST } from '../route'

const payload = { title: 'Gol!', body: 'Ceuta marca' }
const makeRequest = () =>
  new Request('http://localhost/api/push/send', { method: 'POST', body: JSON.stringify(payload) })

beforeEach(() => {
  vi.resetAllMocks()
})

describe('POST /api/push/send', () => {
  it('returns 401 when not authenticated', async () => {
    vi.mocked(checkAdminAuth).mockResolvedValue(false)
    expect((await POST(makeRequest())).status).toBe(401)
    expect(sendPush).not.toHaveBeenCalled()
  })

  it('sends through sendPush, which never reaches fans outside production', async () => {
    vi.mocked(checkAdminAuth).mockResolvedValue(true)
    vi.mocked(sendPush).mockResolvedValue({ sent: 1, total: 2 })
    expect(await (await POST(makeRequest())).json()).toMatchObject({ ok: true, sent: 1, total: 2 })
    expect(sendPush).toHaveBeenCalledWith(payload)
  })
})
