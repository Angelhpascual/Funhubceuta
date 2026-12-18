import { Suspense } from 'react'
import type { Metadata } from 'next'
import { StandingsHero } from '@/features/standings/StandingsHero'
import { StandingsContent } from '@/features/standings/StandingsContent'
import { StandingsContentSkeleton } from '@/features/standings/StandingsContentSkeleton'

export const metadata: Metadata = {
  title: 'Clasificación | AD Ceuta FC Info',
  description:
    'Tabla de clasificación de la Liga Hypermotion. Posición, puntos, goles y racha del AD Ceuta FC.',
}

export const revalidate = 300

export default function ClasificacionServerPage() {
  return (
    <div className="page">
      <StandingsHero />
      <Suspense fallback={<StandingsContentSkeleton />}>
        <StandingsContent />
      </Suspense>
    </div>
  )
}
