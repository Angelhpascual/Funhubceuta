import { requireAdminPage } from '@/infrastructure/admin/auth'
import { MatchesSupabaseRepository } from '@/infrastructure/supabase/MatchesSupabaseRepository'
import { MatchesClient } from './MatchesClient'

export default async function MatchesAdminPage() {
  await requireAdminPage()
  const repo = new MatchesSupabaseRepository()
  const matches = await repo.fetchScheduled()
  return <MatchesClient matches={matches} />
}
