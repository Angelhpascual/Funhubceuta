import { madridDateString } from './madridTime'

export type KickoffPhase = 'upcoming' | 'matchday' | 'imminent'

const IMMINENT_MS = 60 * 60_000

function parseKickoff(startDate: string | undefined): Date | null {
  const kickoff = new Date(startDate ?? '')
  return Number.isNaN(kickoff.getTime()) ? null : kickoff
}

// ESPN reports state 'pre' from days before a match, so 'pre' alone does not
// mean it is match day or that kickoff is close.
export function getKickoffPhase(
  startDate: string | undefined,
  now: Date = new Date()
): KickoffPhase {
  const kickoff = parseKickoff(startDate)
  if (!kickoff || kickoff.getTime() - now.getTime() <= IMMINENT_MS) return 'imminent'
  return madridDateString(kickoff) === madridDateString(now) ? 'matchday' : 'upcoming'
}

export function formatKickoff(startDate: string | undefined): string {
  const kickoff = parseKickoff(startDate)
  if (!kickoff) return ''
  const timeZone = 'Europe/Madrid'
  const day = new Intl.DateTimeFormat('es-ES', {
    timeZone,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(kickoff)
  const time = new Intl.DateTimeFormat('es-ES', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
  }).format(kickoff)
  return `${day} · ${time}`
}
