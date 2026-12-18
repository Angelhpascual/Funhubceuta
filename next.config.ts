import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  allowedDevOrigins: ['192.168.1.64'],
  experimental: {},
  serverExternalPackages: ['@sparticuz/chromium', 'puppeteer-core', 'puppeteer'],
  // Turbopack's output tracing misses @sparticuz/chromium's binary
  // (dynamically resolved at runtime) — include it explicitly for the
  // Puppeteer-based scraper routes so the serverless bundle ships it.
  outputFileTracingIncludes: {
    '/api/cron/squad': ['./node_modules/@sparticuz/chromium/bin/**/*'],
    '/api/cron/matches': ['./node_modules/@sparticuz/chromium/bin/**/*'],
    '/api/matches/seed': ['./node_modules/@sparticuz/chromium/bin/**/*'],
  },
  async headers() {
    return [
      // Safari restored the loading screen frozen when it kept this page in memory.
      { source: '/', headers: [{ key: 'Cache-Control', value: 'no-store' }] },
      {
        source: '/:path*',
        headers: [
          // Other sites can't show the app (or the admin login) inside a frame.
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=(), payment=()',
          },
        ],
      },
    ]
  },
  images: {
    minimumCacheTTL: 604800, // 7 días
    formats: ['image/avif', 'image/webp'],
    qualities: [65, 70, 75],
    deviceSizes: [390, 640, 828, 1080],
    imageSizes: [48, 88, 110, 220],
    localPatterns: [
      { pathname: '/api/proxy/image' },
      { pathname: '/mascota/**' },
      { pathname: '/*.webp' },
      { pathname: '/*.png' },
      { pathname: '/logos/**' },
    ],
    remotePatterns: [
      { protocol: 'https', hostname: 'r2.thesportsdb.com' },
      { protocol: 'https', hostname: 'assets.laliga.com' },
      { protocol: 'https', hostname: 'a.espncdn.com' },
      { protocol: 'https', hostname: '**.supabase.co', pathname: '/storage/v1/object/public/**' },
      // Fotos de jugadores en mercado (dominios externos)
      { protocol: 'https', hostname: 'adceutafc.com' },
      { protocol: 'https', hostname: 'www.adceutafc.com' },
      { protocol: 'https', hostname: 'static.elpueblodeceuta.es' },
      { protocol: 'https', hostname: 'elfarodeceuta.es' },
      { protocol: 'https', hostname: 'teleceuta.com' },
      { protocol: 'https', hostname: 'teleceuta.fra1.digitaloceanspaces.com' },
      { protocol: 'https', hostname: 'lh3.googleusercontent.com' },
      { protocol: 'https', hostname: 'upload.wikimedia.org' },
      { protocol: 'https', hostname: 'doragonsports.com' },
      { protocol: 'https', hostname: 'imagenes2.mundodeportivo.com' },
      { protocol: 'https', hostname: 'objetos-xlk.estaticos-marca.com' },
      { protocol: 'https', hostname: 'estaticos-cdn.prensaiberica.es' },
      { protocol: 'https', hostname: 'img.asmedia.epimg.net' },
      { protocol: 'https', hostname: 'www.laverdaddeceuta.com' },
      { protocol: 'https', hostname: 'www.ceutatv.com' },
      { protocol: 'https', hostname: 'www.ceutaactualidad.com' },
      { protocol: 'https', hostname: 'www.ceutaldia.com' },
      { protocol: 'https', hostname: 'ceutaldia.com' },
      { protocol: 'https', hostname: 'www.rtvce.es' },
      { protocol: 'https', hostname: 'www.elpueblodeceuta.es' },
      { protocol: 'https', hostname: 'ceutadeportiva.com' },
      { protocol: 'https', hostname: 'www.ceutadeportiva.com' },
      { protocol: 'https', hostname: 'i.ytimg.com' },
      { protocol: 'https', hostname: 'tienda.adceutafc.com' },
    ],
  },
}

export default nextConfig
