import { NextResponse } from 'next/server'
import {
  getActivePredictionSession,
  upsertPrediction,
} from '@/infrastructure/supabase/PredictionRepository'
import { allowRequest, tooManyRequests } from '@/infrastructure/security/rateLimit'
import { isFingerprint } from '@/lib/fingerprint'
import { apiError } from '@/lib/apiError'

export async function POST(request: Request) {
  try {
    if (!(await allowRequest(request, { scope: 'prediction', limit: 30, windowSeconds: 3600 })))
      return tooManyRequests()

    const { sessionId, fingerprint, home, away, nickname } = await request.json()

    if (!sessionId || !isFingerprint(fingerprint) || home == null || away == null) {
      return NextResponse.json({ error: 'Faltan datos' }, { status: 400 })
    }
    if (
      !Number.isInteger(home) ||
      !Number.isInteger(away) ||
      home < 0 ||
      home > 9 ||
      away < 0 ||
      away > 9
    ) {
      return NextResponse.json({ error: 'Marcador inválido' }, { status: 400 })
    }

    const name = typeof nickname === 'string' ? nickname.trim().slice(0, 24) : undefined

    const session = await getActivePredictionSession()
    if (!session || session.id !== sessionId) {
      return NextResponse.json({ error: 'Sesión no encontrada' }, { status: 404 })
    }
    if (session.status !== 'open') {
      return NextResponse.json({ error: 'La predicción no está abierta' }, { status: 400 })
    }

    const { error } = await upsertPrediction(sessionId, fingerprint, home, away, name)
    if (error) return apiError(error)

    return NextResponse.json({ ok: true })
  } catch (err) {
    return apiError(err)
  }
}
