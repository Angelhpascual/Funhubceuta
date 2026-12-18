'use client'

import { useEffect, useState, Suspense } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { MatchLineup } from '@/domain/match/Lineup'
import { LineupField } from '@/features/matches/LineupField'

function LineupContent() {
  const params = useSearchParams()
  const router = useRouter()
  const eventId = params.get('eventId')
  const matchLabel = params.get('match') ?? 'Alineación'
  const score = params.get('score') // e.g. "1-0"

  const [lineup, setLineup] = useState<MatchLineup | null>(null)
  const [fetching, setFetching] = useState(true)
  const [fetchFailed, setFetchFailed] = useState(false)
  // Without a match id there is nothing to load: that is known from the URL.
  const loading = Boolean(eventId) && fetching
  const error = !eventId || fetchFailed

  useEffect(() => {
    if (!eventId) return
    fetch(`/api/matches/lineup?eventId=${eventId}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.available) setLineup(d)
        else setFetchFailed(true)
      })
      .catch(() => setFetchFailed(true))
      .finally(() => setFetching(false))
  }, [eventId])

  return (
    <div className="page">
      {/* ── HERO ── */}
      <div className="relative overflow-hidden bg-ceuta-black px-[18px] pb-[52px] pt-[22px] text-white">
        {/* rayas — sólo esquina derecha, no invaden el texto */}
        <div className="pointer-events-none absolute bottom-0 right-0 top-0 w-[120px] [background:repeating-linear-gradient(-45deg,_white_0_14px,_var(--black)_14px_28px)] [clip-path:polygon(60px_0,_100%_0,_100%_100%,_0_100%)]" />

        {/* todo el contenido con z-10 para quedar por encima de las rayas */}
        <div className="relative z-10">
          <button
            type="button"
            onClick={() => router.back()}
            className="mb-3 flex items-center gap-2 font-display text-[11px] font-bold uppercase tracking-[0.14em] text-white"
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M19 12H5M12 5l-7 7 7 7" />
            </svg>
            Volver
          </button>
          <div className="flex items-center gap-2 font-display text-[11px] font-bold uppercase tracking-[0.16em] text-ceuta-red">
            <div className="h-0.5 w-[18px] bg-ceuta-red" />
            Once inicial
            {score && <span className="text-ceuta-red"> · {score.replace('-', '–')}</span>}
          </div>

          <div className="mt-2 pr-[70px] font-display text-[32px] font-black uppercase leading-[0.95]">
            {matchLabel.includes(' vs ') ? (
              <>
                {matchLabel.split(' vs ')[0]}
                <em className="not-italic text-ceuta-red"> vs </em>
                {matchLabel.split(' vs ')[1]}
              </>
            ) : (
              matchLabel
            )}
          </div>
        </div>
      </div>

      {/* ── CONTENT ── */}
      <div className="relative z-[2] -mt-7 mx-3">
        {loading && (
          <div className="rounded-[14px] border-2 border-ceuta-black bg-white p-8 text-center">
            <div className="font-display text-[11px] font-bold uppercase tracking-[0.14em] text-ceuta-muted">
              Cargando alineación…
            </div>
          </div>
        )}

        {!loading && error && (
          <div className="rounded-[14px] border-2 border-ceuta-black bg-white p-8 text-center">
            <div className="text-4xl mb-3">📋</div>
            <div className="font-display text-[16px] font-black uppercase tracking-[0.04em] text-ceuta-black">
              Alineación no disponible
            </div>
            <div className="mt-1.5 font-display text-[11px] font-semibold uppercase tracking-[0.1em] text-ceuta-muted">
              Se publicará ~30 min antes del partido
            </div>
          </div>
        )}

        {!loading && lineup && <LineupField lineup={lineup} />}
      </div>

      <div className="h-6" />
    </div>
  )
}

export default function AlineacionPage() {
  return (
    <Suspense>
      <LineupContent />
    </Suspense>
  )
}
