import { getAppEnv } from '@/lib/appEnv'
import { CRON_SECRET_HEADER } from './auth'

// Never taken from the request's Host header: the cron secret goes to this address.
function baseUrl(): string {
  const configured = process.env.NEXT_PUBLIC_BASE_URL
  if (getAppEnv() === 'production') return configured ?? 'https://adceutainfo.vercel.app'
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`
  return configured ?? 'http://localhost:3000'
}

/**
 * Runs a cron route right away, without QStash. The secret travels in a
 * header because addresses, unlike headers, end up in access logs.
 */
export async function callCron(path: string): Promise<Record<string, unknown>> {
  const secret = process.env.TEST_SECRET
  if (!secret) throw new Error('TEST_SECRET no configurado')

  const res = await fetch(`${baseUrl()}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', [CRON_SECRET_HEADER]: secret },
    body: '{}',
  })
  if (!res.ok) {
    const text = await res.text().catch(() => res.statusText)
    throw new Error(`Error ${res.status}: ${text.slice(0, 200)}`)
  }
  return res.json()
}
