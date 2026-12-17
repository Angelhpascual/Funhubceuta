import { NextResponse } from 'next/server'
import { castMvpVote, getActiveMvpSession } from '@/infrastructure/supabase/MvpRepository'
import { allowRequest, tooManyRequests } from '@/infrastructure/security/rateLimit'
import { isFingerprint } from '@/lib/fingerprint'
import { withApi } from '@/lib/apiError'

// Without accounts a vote can't be tied to a person. The daily cap bounds how
// much one connection can stuff, while leaving room for a family or a bar
// behind the same address.
const PER_MINUTE = { scope: 'mvp-vote-minute', limit: 5, windowSeconds: 60 }
const PER_DAY = { scope: 'mvp-vote-day', limit: 40, windowSeconds: 86_400 }

export const POST = withApi(async (request: Request) => {
  if (!(await allowRequest(request, PER_MINUTE)) || !(await allowRequest(request, PER_DAY))) {
    return tooManyRequests()
  }

  const { sessionId, candidateId, fingerprint } = await request.json()
  if (!sessionId || !candidateId || !isFingerprint(fingerprint)) {
    return NextResponse.json({ error: 'Missing fields' }, { status: 400 })
  }

  const session = await getActiveMvpSession()
  if (!session || session.id !== sessionId || session.status !== 'open') {
    return NextResponse.json({ error: 'Votación no activa' }, { status: 400 })
  }
  if (!session.candidates.some((c) => c.id === candidateId)) {
    return NextResponse.json({ error: 'Candidato no válido' }, { status: 400 })
  }

  // Upsert por (session_id, fingerprint): primer voto inserta, votos siguientes actualizan el candidato
  const { error } = await castMvpVote(sessionId, candidateId, fingerprint)
  if (error) {
    return NextResponse.json({ error: 'Error al votar' }, { status: 500 })
  }

  return NextResponse.json({ ok: true })
})
