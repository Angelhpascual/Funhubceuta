import { NextRequest, NextResponse } from 'next/server'
import sharp from 'sharp'

const ALLOWED_DOMAINS = [
  'adceutafc.com',
  'static.elpueblodeceuta.es',
  'elfarodeceuta.es',
  'teleceuta.com',
  'teleceuta.fra1.digitaloceanspaces.com',
  'assets.laliga.com',
  'r2.thesportsdb.com',
  'www.laverdaddeceuta.com',
  'www.ceutatv.com',
  'www.ceutaactualidad.com',
  'www.ceutaldia.com',
  'ceutaldia.com',
  'www.rtvce.es',
  'www.elpueblodeceuta.es',
  'img.asmedia.epimg.net',
  'imagenes2.mundodeportivo.com',
  'objetos-xlk.estaticos-marca.com',
  'estaticos-cdn.prensaiberica.es',
  'lh3.googleusercontent.com',
  'a.espncdn.com',
  'i.ytimg.com',
  'upload.wikimedia.org',
  'doragonsports.com',
  new URL(process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co').hostname,
  'ceutadeportiva.com',
  'www.ceutadeportiva.com',
]

function imageResponse(
  body: ArrayBuffer | Buffer,
  contentType: string,
  timings: { upstream: number; transform?: number; total: number }
) {
  return new NextResponse(body instanceof ArrayBuffer ? body : new Uint8Array(body), {
    headers: {
      'Content-Type': contentType,
      'Cache-Control': 'public, max-age=604800, stale-while-revalidate=86400, immutable',
      'Server-Timing': [
        `origin;dur=${timings.upstream.toFixed(1)}`,
        timings.transform !== undefined ? `transform;dur=${timings.transform.toFixed(1)}` : null,
        `total;dur=${timings.total.toFixed(1)}`,
      ]
        .filter(Boolean)
        .join(', '),
      Vary: 'Accept',
      // Opened on its own, an SVG could run scripts on this domain.
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox",
      'X-Content-Type-Options': 'nosniff',
    },
  })
}

const MAX_BYTES = 15 * 1024 * 1024
const MAX_REDIRECTS = 3

function isAllowed(url: URL): boolean {
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return false
  return ALLOWED_DOMAINS.some((d) => url.hostname === d || url.hostname.endsWith(`.${d}`))
}

// Redirects are followed by hand so that every hop is checked: an allowed site
// could otherwise send the server to any address.
async function fetchImage(start: URL): Promise<Response | null> {
  const signal = AbortSignal.timeout(10000)
  let url = start
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const res = await fetch(url.toString(), {
      next: { revalidate: 604800 },
      redirect: 'manual',
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36',
        Referer: `https://${url.hostname}/`,
        Accept: 'image/*,*/*',
      },
      signal,
    })
    const location = res.headers.get('location')
    if (res.status < 300 || res.status >= 400 || !location) return res
    url = new URL(location, url)
    if (!isAllowed(url)) return null
  }
  return null
}

async function readLimited(res: Response): Promise<ArrayBuffer | null> {
  if (Number(res.headers.get('content-length') ?? 0) > MAX_BYTES) return null
  const chunks: Uint8Array[] = []
  let size = 0
  const reader = res.body?.getReader()
  while (reader) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > MAX_BYTES) {
      await reader.cancel()
      return null
    }
    chunks.push(value)
  }
  return new Uint8Array(Buffer.concat(chunks)).buffer
}

export async function GET(request: NextRequest) {
  const startedAt = performance.now()
  const url = request.nextUrl.searchParams.get('url')
  if (!url) return NextResponse.json({ error: 'Missing url' }, { status: 400 })
  const width = parseInt(request.nextUrl.searchParams.get('w') ?? '', 10)
  const quality = parseInt(request.nextUrl.searchParams.get('q') ?? '70', 10)
  const targetWidth = Number.isFinite(width) ? Math.min(Math.max(width, 32), 1200) : null
  const targetQuality = Number.isFinite(quality) ? Math.min(Math.max(quality, 45), 85) : 70

  let target: URL
  try {
    target = new URL(url)
  } catch {
    return NextResponse.json({ error: 'Invalid url' }, { status: 400 })
  }
  if (!isAllowed(target)) return NextResponse.json({ error: 'Domain not allowed' }, { status: 403 })

  const upstreamStartedAt = performance.now()
  const res = await fetchImage(target)
  const upstreamMs = performance.now() - upstreamStartedAt

  if (!res?.ok) return NextResponse.json({ error: 'Failed to fetch image' }, { status: 502 })

  const contentType = res.headers.get('content-type') ?? 'image/jpeg'
  if (!contentType.startsWith('image/'))
    return NextResponse.json({ error: 'Not an image' }, { status: 415 })
  const buffer = await readLimited(res)
  if (!buffer) return NextResponse.json({ error: 'Image too large' }, { status: 413 })
  const acceptsAvif = request.headers.get('accept')?.includes('image/avif') ?? false
  const acceptsWebp = request.headers.get('accept')?.includes('image/webp') ?? false

  if (targetWidth && !contentType.includes('svg')) {
    try {
      const transformStartedAt = performance.now()
      const transformer = sharp(Buffer.from(buffer), { animated: false }).resize({
        width: targetWidth,
        withoutEnlargement: true,
      })

      if (acceptsAvif) {
        const optimized = await transformer.avif({ quality: targetQuality }).toBuffer()
        return imageResponse(optimized, 'image/avif', {
          upstream: upstreamMs,
          transform: performance.now() - transformStartedAt,
          total: performance.now() - startedAt,
        })
      }

      if (acceptsWebp) {
        const optimized = await transformer.webp({ quality: targetQuality }).toBuffer()
        return imageResponse(optimized, 'image/webp', {
          upstream: upstreamMs,
          transform: performance.now() - transformStartedAt,
          total: performance.now() - startedAt,
        })
      }

      const optimized = await transformer.jpeg({ quality: targetQuality }).toBuffer()
      return imageResponse(optimized, 'image/jpeg', {
        upstream: upstreamMs,
        transform: performance.now() - transformStartedAt,
        total: performance.now() - startedAt,
      })
    } catch {
      // Fall back to the original response if sharp cannot decode a remote image.
    }
  }

  return imageResponse(buffer, contentType, {
    upstream: upstreamMs,
    total: performance.now() - startedAt,
  })
}
