import { describe, it, expect, vi, beforeEach } from 'vitest'

// Mock sharp so no native bindings needed in test
vi.mock('sharp', () => {
  const chain = {
    resize: vi.fn().mockReturnThis(),
    webp: vi.fn().mockReturnThis(),
    avif: vi.fn().mockReturnThis(),
    jpeg: vi.fn().mockReturnThis(),
    toBuffer: vi.fn().mockResolvedValue(Buffer.from('optimized-image')),
  }
  return { default: vi.fn(() => chain) }
})

import { GET } from '../route'
import { NextRequest } from 'next/server'

beforeEach(() => {
  vi.resetAllMocks()
})

function makeRequest(url: string, accept = '') {
  return new NextRequest(`http://localhost/api/proxy/image?url=${encodeURIComponent(url)}`, {
    headers: { Accept: accept },
  })
}

function mockFetch(ok: boolean, contentType = 'image/jpeg') {
  vi.spyOn(global, 'fetch').mockResolvedValue(
    new Response(Buffer.from('fake-image'), {
      status: ok ? 200 : 502,
      headers: { 'Content-Type': contentType },
    })
  )
}

describe('GET /api/proxy/image', () => {
  it('returns 400 when url param is missing', async () => {
    const res = await GET(new NextRequest('http://localhost/api/proxy/image'))
    expect(res.status).toBe(400)
  })

  it('returns 400 for invalid url', async () => {
    const res = await GET(new NextRequest('http://localhost/api/proxy/image?url=not-a-url'))
    expect(res.status).toBe(400)
  })

  it('returns 403 for disallowed domain', async () => {
    const res = await GET(makeRequest('https://evil.com/image.jpg'))
    expect(res.status).toBe(403)
  })

  it('proxies image from allowed domain', async () => {
    mockFetch(true, 'image/jpeg')
    const res = await GET(makeRequest('https://a.espncdn.com/photo.jpg'))
    expect(res.status).toBe(200)
    expect(res.headers.get('Cache-Control')).toContain('max-age=604800')
  })

  it('returns 502 when upstream fetch fails', async () => {
    mockFetch(false)
    const res = await GET(makeRequest('https://a.espncdn.com/photo.jpg'))
    expect(res.status).toBe(502)
  })

  it('sets correct Content-Type from upstream', async () => {
    mockFetch(true, 'image/png')
    const req = new NextRequest(
      `http://localhost/api/proxy/image?url=${encodeURIComponent('https://a.espncdn.com/photo.png')}`
    )
    const res = await GET(req)
    expect(res.headers.get('Content-Type')).toBe('image/png')
  })

  it('does not follow a redirect to another site', async () => {
    const fetchSpy = vi
      .spyOn(global, 'fetch')
      .mockResolvedValue(
        new Response(null, { status: 302, headers: { Location: 'http://169.254.169.254/latest' } })
      )
    const res = await GET(makeRequest('https://a.espncdn.com/photo.jpg'))
    expect(res.status).toBe(502)
    expect(fetchSpy).toHaveBeenCalledTimes(1)
  })

  it('follows a redirect within the allowed sites', async () => {
    vi.spyOn(global, 'fetch')
      .mockResolvedValueOnce(new Response(null, { status: 301, headers: { Location: '/new.jpg' } }))
      .mockResolvedValueOnce(
        new Response(Buffer.from('img'), { headers: { 'Content-Type': 'image/jpeg' } })
      )
    expect((await GET(makeRequest('https://a.espncdn.com/photo.jpg'))).status).toBe(200)
  })

  it('refuses web pages and oversized files', async () => {
    mockFetch(true, 'text/html')
    expect((await GET(makeRequest('https://a.espncdn.com/page'))).status).toBe(415)
    vi.spyOn(global, 'fetch').mockResolvedValue(
      new Response('x', {
        headers: { 'Content-Type': 'image/png', 'Content-Length': String(50 * 1024 * 1024) },
      })
    )
    expect((await GET(makeRequest('https://a.espncdn.com/big.png'))).status).toBe(413)
  })
})
