import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/infrastructure/admin/auth', () => ({
  checkAdminAuth: vi.fn(),
  revokeAdminSessions: vi.fn(),
}))

import { checkAdminAuth, revokeAdminSessions } from '@/infrastructure/admin/auth'
import { POST } from '../route'

beforeEach(() => {
  vi.resetAllMocks()
})

describe('POST /api/admin/logout', () => {
  it('closes every session and clears the cookie', async () => {
    vi.mocked(checkAdminAuth).mockResolvedValue(true)
    const res = await POST()
    expect((await res.json()).ok).toBe(true)
    expect(revokeAdminSessions).toHaveBeenCalled()
    expect(res.headers.get('Set-Cookie')).toContain('admin_session=')
    expect(res.headers.get('Set-Cookie')).toContain('Max-Age=0')
  })

  it('does not let a stranger close the admin sessions', async () => {
    vi.mocked(checkAdminAuth).mockResolvedValue(false)
    await POST()
    expect(revokeAdminSessions).not.toHaveBeenCalled()
  })
})
