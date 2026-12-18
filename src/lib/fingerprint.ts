const KEY = 'mvp_fp'

export function getFingerprint(): string {
  if (typeof window === 'undefined') return ''
  let fp = localStorage.getItem(KEY)
  if (!fp) {
    // It is the only proof that a prediction is yours, so it must not be guessable.
    fp = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
      b.toString(16).padStart(2, '0')
    ).join('')
    localStorage.setItem(KEY, fp)
  }
  return fp
}

export function isFingerprint(value: unknown): value is string {
  return typeof value === 'string' && /^[a-z0-9]{10,64}$/.test(value)
}
