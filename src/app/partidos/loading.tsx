import { MatchesHero } from '@/features/matches/MatchesHero'
import { MatchesContentSkeleton } from '@/features/matches/MatchesContentSkeleton'

export default function Loading() {
  return (
    <div className="page">
      <MatchesHero />
      <MatchesContentSkeleton />
    </div>
  )
}
