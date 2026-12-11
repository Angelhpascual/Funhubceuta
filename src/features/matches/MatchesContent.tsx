import { fetchSeasonMatches, fetchPreviousSeasonMatches } from '@/lib/serverFetches'
import { MatchesPage } from './MatchesPage'

export async function MatchesContent() {
  const [{ upcoming, results }, previousSeason] = await Promise.all([
    fetchSeasonMatches(),
    fetchPreviousSeasonMatches(),
  ])

  const previous = previousSeason
    .filter((m) => m.status === 'finished')
    .sort((a, b) => b.date.localeCompare(a.date))

  return (
    <MatchesPage
      upcoming={upcoming}
      results={results}
      previousSeason={previous}
    />
  )
}
