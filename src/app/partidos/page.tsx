import { Suspense } from 'react'
import type { Metadata } from 'next'
import { MatchesHero } from '@/features/matches/MatchesHero'
import { MatchesContent } from '@/features/matches/MatchesContent'
import { MatchesContentSkeleton } from '@/features/matches/MatchesContentSkeleton'

export const metadata: Metadata = {
  title: 'Partidos | AD Ceuta FC Info',
  description:
    'Calendario y resultados del AD Ceuta FC en la Liga Hypermotion. Próximos partidos, jornadas y marcadores.',
}

export const revalidate = 300

export default function MatchesServerPage() {
  return (
    <div className="page">
      {/* Renders immediately — no await */}
      <MatchesHero />

      {/* Dynamic sections stream in; skeleton shown while awaiting data */}
      <Suspense fallback={<MatchesContentSkeleton />}>
        <MatchesContent />
      </Suspense>
    </div>
  )
}
