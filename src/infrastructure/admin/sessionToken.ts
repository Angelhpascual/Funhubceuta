// Web Crypto only: this runs both in the middleware (Edge) and in API routes.

export const ADMIN_COOKIE = 'admin_session'
export const ADMIN_SESSION_SECONDS = 60 * 60 * 24 * 30

async function sign(payload: string, password: string): Promise<string> {
  // The service key makes a leaked cookie useless for guessing the password offline.
  const secret = `${password}:${process.env.SUPABASE_SERVICE_ROLE_KEY ?? ''}`
  const encoder = new TextEncoder()
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  )
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(payload))
  return Array.from(new Uint8Array(signature), (b) => b.toString(16).padStart(2, '0')).join('')
}

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

export async function createSessionToken(password: string, issuedAt = Date.now()): Promise<string> {
  const payload = `${issuedAt}.${crypto.randomUUID()}`
  return `${payload}.${await sign(payload, password)}`
}

/** Returns when the session was issued, or null if it is forged or expired. */
export async function readSessionToken(
  token: string | undefined,
  password: string | undefined
): Promise<number | null> {
  if (!token || !password) return null
  const [issued, nonce, signature, ...rest] = token.split('.')
  if (!issued || !nonce || !signature || rest.length > 0) return null
  if (!safeEqual(signature, await sign(`${issued}.${nonce}`, password))) return null
  const issuedAt = Number(issued)
  const age = Date.now() - issuedAt
  return Number.isFinite(issuedAt) && age < ADMIN_SESSION_SECONDS * 1000 ? issuedAt : null
}
