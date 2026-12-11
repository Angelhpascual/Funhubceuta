import { StandingsHero } from '@/features/standings/StandingsHero'
import { StandingsContentSkeleton } from '@/features/standings/StandingsContentSkeleton'

export default function Loading() {
  return (
    <div className="page">
      <StandingsHero />
      <StandingsContentSkeleton />
    </div>
  )
}
