'use client'

import { useState, useEffect } from 'react'

export interface MvpPlayer {
  id: string
  name: string
  dorsal: number
  position: string
  photoUrl: string | null
}

export interface MvpMatch {
  id: string
  homeTeam: string
  awayTeam: string
  homeScore: number
  awayScore: number
  homeCrest: string | null
  awayCrest: string | null
  date: string // e.g. "16 Ago"
  players: MvpPlayer[]
}

function shortPos(p: string) {
  if (!p) return ''
  const map: Record<string, string> = {
    PORTERO: 'POR', DEFENSA: 'DEF', CENTROCAMPISTA: 'MED', DELANTERO: 'DEL',
  }
  return map[p.toUpperCase()] ?? p.slice(0, 3).toUpperCase()
}

function initials(name: string) {
  return name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()
}

function Crest({ url, name, size = 28 }: { url: string | null; name: string; size?: number }) {
  if (url) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={url} alt={name} style={{ width: size, height: size }} className="object-contain" />
  }
  return (
    <div
      className="flex items-center justify-center rounded-full bg-white/10 font-display text-[9px] font-black text-white"
      style={{ width: size, height: size }}
    >
      {name.slice(0, 2).toUpperCase()}
    </div>
  )
}

function PlayerAvatar({ player }: { player: MvpPlayer }) {
  if (player.photoUrl && !player.photoUrl.includes('/default/')) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={player.photoUrl} alt={player.name} className="size-[52px] rounded-full object-cover object-top" />
  }
  return (
    <div className="size-[52px] flex items-center justify-center rounded-full bg-white/10 font-display text-[13px] font-black text-white">
      {initials(player.name)}
    </div>
  )
}

function PlayerAvatarSm({ player }: { player: MvpPlayer }) {
  if (player.photoUrl && !player.photoUrl.includes('/default/')) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={player.photoUrl} alt={player.name} className="size-10 rounded-full object-cover object-top" />
  }
  return (
    <div className="size-10 flex items-center justify-center rounded-full bg-white/10 font-display text-[11px] font-black text-white">
      {initials(player.name)}
    </div>
  )
}

function MatchHeader({ match }: { match: MvpMatch }) {
  return (
    <div className="mb-4 flex items-center gap-3">
      <div className="flex items-center gap-1.5">
        <Crest url={match.homeCrest} name={match.homeTeam} size={22} />
        <span className="font-display text-[12px] font-black text-white">
          {match.homeScore}
        </span>
      </div>
      <span className="font-display text-[10px] text-white/30">–</span>
      <div className="flex items-center gap-1.5">
        <span className="font-display text-[12px] font-black text-white">
          {match.awayScore}
        </span>
        <Crest url={match.awayCrest} name={match.awayTeam} size={22} />
      </div>
      <span className="font-display text-[10px] text-white/40 ml-1">· {match.date}</span>
    </div>
  )
}

function VoteView({ match, onVote }: { match: MvpMatch; onVote: (id: string) => void }) {
  const [selected, setSelected] = useState<string | null>(null)

  return (
    <div className="mx-3 relative overflow-hidden rounded-[14px] bg-ceuta-black px-[18px] pb-[18px] pt-5 text-white">
      <div
        className="pointer-events-none absolute bottom-0 right-0 top-0 w-[110px]"
        style={{ background: 'repeating-linear-gradient(-45deg, transparent 0 7px, rgba(255,255,255,0.04) 7px 14px)' }}
      />
      <div className="mb-1 font-display text-[10px] font-bold uppercase tracking-[0.14em] text-ceuta-gold">
        ¿Quién fue el mejor?
      </div>
      <div className="mb-3 font-display text-[18px] font-black uppercase leading-tight text-white">
        Elige al MVP
      </div>

      <MatchHeader match={match} />

      <div className="grid grid-cols-3 gap-2">
        {match.players.map((p) => {
          const isSelected = selected === p.id
          return (
            <button
              key={p.id}
              onClick={() => setSelected(p.id)}
              className="relative flex flex-col items-center gap-1.5 rounded-[10px] px-1.5 py-3 transition-all"
              style={{
                backgroundColor: isSelected ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.04)',
                border: isSelected ? '1.5px solid rgba(255,255,255,0.35)' : '1.5px solid transparent',
              }}
            >
              <div className="relative">
                <PlayerAvatar player={p} />
                {isSelected && (
                  <div
                    className="absolute -right-0.5 -top-0.5 flex size-[16px] items-center justify-center rounded-full font-display text-[9px] font-black text-black"
                    style={{ backgroundColor: 'var(--gold)' }}
                  >
                    ✓
                  </div>
                )}
              </div>
              <span className="font-display text-[9px] font-bold uppercase tracking-[0.04em] text-white/80 text-center leading-tight">
                {p.name.split(' ')[0]}
              </span>
              <span className="font-display text-[8px] text-white/35">
                {shortPos(p.position)} · {p.dorsal}
              </span>
            </button>
          )
        })}
      </div>

      <button
        onClick={() => selected && onVote(selected)}
        disabled={!selected}
        className="mt-3 w-full rounded-[8px] py-2.5 font-display text-[11px] font-black uppercase tracking-[0.1em] transition-all"
        style={{
          backgroundColor: selected ? 'var(--gold)' : 'rgba(255,255,255,0.06)',
          color: selected ? '#0A0A0A' : 'rgba(255,255,255,0.25)',
        }}
      >
        Votar
      </button>
    </div>
  )
}

function ResultsView({ match, voted, mockVotes }: { match: MvpMatch; voted: string; mockVotes: Record<string, number> }) {
  const total = Object.values(mockVotes).reduce((a, b) => a + b, 0)
  const sorted = [...match.players].sort((a, b) => (mockVotes[b.id] ?? 0) - (mockVotes[a.id] ?? 0))
  const winner = sorted[0]

  return (
    <div className="mx-3 relative overflow-hidden rounded-[14px] bg-ceuta-black px-[18px] pb-[18px] pt-5 text-white">
      <div
        className="pointer-events-none absolute bottom-0 right-0 top-0 w-[110px]"
        style={{ background: 'repeating-linear-gradient(-45deg, transparent 0 7px, rgba(255,255,255,0.04) 7px 14px)' }}
      />

      <div className="mb-1 font-display text-[10px] font-bold uppercase tracking-[0.14em] text-ceuta-gold">
        MVP del partido
      </div>

      <MatchHeader match={match} />

      <div className="mb-4 flex items-center gap-3">
        <PlayerAvatarSm player={winner} />
        <div>
          <div className="font-display text-[10px] font-bold uppercase tracking-[0.1em] text-ceuta-gold">
            El mejor · {Math.round(((mockVotes[winner.id] ?? 0) / total) * 100)}% de votos
          </div>
          <div className="font-display text-[16px] font-black uppercase leading-tight text-white">
            {winner.name}
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-2.5">
        {sorted.map((p) => {
          const pct = total > 0 ? Math.round(((mockVotes[p.id] ?? 0) / total) * 100) : 0
          const isWinner = p.id === winner.id
          const isVoted = p.id === voted
          return (
            <div key={p.id} className="flex items-center gap-2.5">
              <PlayerAvatarSm player={p} />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-1">
                  <span className={`font-display text-[11px] font-bold uppercase truncate ${isWinner ? 'text-ceuta-gold' : 'text-white/60'}`}>
                    {p.name.split(' ')[0]}
                    {isVoted && <span className="ml-1 text-[9px] text-white/40">· tú</span>}
                  </span>
                  <span className={`font-display text-[12px] font-black ml-2 shrink-0 ${isWinner ? 'text-ceuta-gold' : 'text-white/40'}`}>
                    {pct}%
                  </span>
                </div>
                <div className="h-[3px] w-full rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-700"
                    style={{ width: `${pct}%`, backgroundColor: isWinner ? 'var(--gold)' : 'rgba(255,255,255,0.25)' }}
                  />
                </div>
              </div>
            </div>
          )
        })}
      </div>

      <div className="mt-3 text-right font-display text-[10px] text-white/25">
        {total} votos
      </div>
    </div>
  )
}

export interface MvpVotingBannerProps {
  match: MvpMatch
  mockVotes?: Record<string, number>
}

export function MvpVotingBanner({ match, mockVotes = {} }: MvpVotingBannerProps) {
  const storageKey = `mvp_voted_${match.id}`
  const [voted, setVoted] = useState<string | null>(null)

  useEffect(() => {
    setVoted(localStorage.getItem(storageKey))
  }, [storageKey])

  function handleVote(playerId: string) {
    localStorage.setItem(storageKey, playerId)
    setVoted(playerId)
  }

  if (voted) return <ResultsView match={match} voted={voted} mockVotes={mockVotes} />
  return <VoteView match={match} onVote={handleVote} />
}
