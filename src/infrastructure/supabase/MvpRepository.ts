import { supabaseAdmin } from './adminClient'
import { getAppEnv } from '@/lib/appEnv'

export type MvpCandidate = {
  id: string
  name: string
  number: number
  position: string
  photo_url?: string
}

export type MvpMatchMeta = {
  home: { name: string; logo: string | null }
  away: { name: string; logo: string | null }
}

export type MvpSession = {
  id: string
  match_label: string
  match_meta: MvpMatchMeta | null
  candidates: MvpCandidate[]
  status: 'pending' | 'open' | 'closed'
  winner_id: string | null
  winner_name: string | null
  winner_votes: number | null
  opened_at: string | null
  closed_at: string | null
  created_at: string
}

export type MvpVoteTally = { candidate_id: string; count: number }

export async function getActiveMvpSession(): Promise<MvpSession | null> {
  const { data } = await supabaseAdmin
    .from('mvp_sessions')
    .select(
      'id, status, match_label, match_meta, candidates, winner_id, winner_name, winner_votes, opened_at, closed_at, created_at'
    )
    .eq('environment', getAppEnv())
    .in('status', ['pending', 'open', 'closed'])
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()
  return data as MvpSession | null
}

// Counted by the database: reading the votes themselves would stop at
// Supabase's 1000-row limit and download one row per voter on every poll.
export async function getMvpVoteTallies(
  sessionId: string,
  candidateIds: string[]
): Promise<MvpVoteTally[]> {
  const tallies = await Promise.all(
    candidateIds.map(async (candidate_id) => {
      const { count, error } = await supabaseAdmin
        .from('mvp_votes')
        .select('id', { count: 'exact', head: true })
        .eq('session_id', sessionId)
        .eq('candidate_id', candidate_id)
        .eq('environment', getAppEnv())
      if (error) throw new Error(`Failed to count votes: ${error.message}`)
      return { candidate_id, count: count ?? 0 }
    })
  )
  return tallies.filter((t) => t.count > 0)
}

export async function castMvpVote(sessionId: string, candidateId: string, fingerprint: string) {
  const { error } = await supabaseAdmin
    .from('mvp_votes')
    .upsert(
      { session_id: sessionId, candidate_id: candidateId, fingerprint, environment: getAppEnv() },
      { onConflict: 'session_id,fingerprint' }
    )
  return { error }
}

export async function createMvpSession(
  matchLabel: string,
  candidates: MvpCandidate[],
  matchMeta?: MvpMatchMeta
) {
  const { data, error } = await supabaseAdmin
    .from('mvp_sessions')
    .insert({
      match_label: matchLabel,
      candidates,
      status: 'pending',
      match_meta: matchMeta ?? null,
      environment: getAppEnv(),
    })
    .select()
    .single()
  return { data, error }
}

export async function openMvpSession(sessionId: string) {
  const { error } = await supabaseAdmin
    .from('mvp_sessions')
    .update({ status: 'open', opened_at: new Date().toISOString() })
    .eq('id', sessionId)
    .eq('environment', getAppEnv())
  return { error }
}

export async function closeMvpSession(sessionId: string) {
  const { data: session } = await supabaseAdmin
    .from('mvp_sessions')
    .select('candidates')
    .eq('id', sessionId)
    .maybeSingle()
  const candidates = (session?.candidates ?? []) as MvpCandidate[]
  const tallies = await getMvpVoteTallies(
    sessionId,
    candidates.map((c) => c.id)
  )

  let winnerId: string | null = null
  let winnerName: string | null = null
  let winnerVotes: number | null = null

  if (tallies.length > 0) {
    const top = tallies.sort((a, b) => b.count - a.count)[0]
    winnerId = top.candidate_id
    winnerVotes = top.count
    winnerName = candidates.find((c) => c.id === winnerId)?.name ?? null
  }

  const { error } = await supabaseAdmin
    .from('mvp_sessions')
    .update({
      status: 'closed',
      closed_at: new Date().toISOString(),
      winner_id: winnerId,
      winner_name: winnerName,
      winner_votes: winnerVotes,
    })
    .eq('id', sessionId)
    .eq('environment', getAppEnv())
  return { error }
}

export async function getMvpHistory(limit = 10) {
  const { data } = await supabaseAdmin
    .from('mvp_sessions')
    .select('id, match_label, winner_name, winner_votes, closed_at')
    .eq('environment', getAppEnv())
    .eq('status', 'closed')
    .order('closed_at', { ascending: false })
    .limit(limit)
  return data ?? []
}

export async function getMvpSeasonRanking() {
  const { data } = await supabaseAdmin
    .from('mvp_sessions')
    .select('winner_name, winner_id, winner_votes, candidates')
    .eq('environment', getAppEnv())
    .eq('status', 'closed')
    .not('winner_name', 'is', null)

  if (!data) return []
  const totals: Record<string, { wins: number; votes: number; photo_url: string | null }> = {}
  for (const row of data) {
    if (!row.winner_name) continue
    const prev = totals[row.winner_name] ?? { wins: 0, votes: 0, photo_url: null }
    const photo =
      prev.photo_url ??
      (row.candidates as MvpCandidate[])?.find((c) => c.id === row.winner_id)?.photo_url ??
      null
    totals[row.winner_name] = {
      wins: prev.wins + 1,
      votes: prev.votes + (row.winner_votes ?? 0),
      photo_url: photo,
    }
  }
  return Object.entries(totals)
    .map(([name, stats]) => ({ name, ...stats }))
    .sort((a, b) => b.wins - a.wins || b.votes - a.votes)
}

export async function logMvpEvent(
  sessionId: string,
  event: string,
  fingerprint: string | null
): Promise<void> {
  await supabaseAdmin.from('mvp_events').insert({
    session_id: sessionId,
    event,
    fingerprint,
    environment: getAppEnv(),
  })
}

export async function deleteMvpSession(sessionId: string) {
  return supabaseAdmin.from('mvp_sessions').delete().eq('id', sessionId)
}
