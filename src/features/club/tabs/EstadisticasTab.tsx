'use client'

import React, { useState } from 'react'
import Image from 'next/image'
import { StandingEntry } from '@/domain/standings/Standings'
import type { LeadersMap } from '../clubTypes'
import { widthPercent } from '@/lib/percentClass'

// Circumference of the results ring (radius 38 in a 90×90 box).
const RING = 2 * Math.PI * 38

const LB_KEYS = [
  { key: 'goals', label: 'Goles', unit: '⚽ Goles en liga' },
  { key: 'assists', label: 'Asistencias', unit: '🎯 Asistencias' },
  { key: 'appearances', label: 'Partidos', unit: '🏟️ Partidos jugados' },
  { key: 'shots', label: 'Tiros', unit: '💥 Tiros totales' },
  { key: 'shots_on_target', label: 'A puerta', unit: '🎳 Tiros a puerta' },
  { key: 'saves', label: 'Paradas', unit: '🧤 Paradas' },
  { key: 'yellow_cards', label: 'Amarillas', unit: '🟨 Tarjetas amarillas' },
  { key: 'red_cards', label: 'Rojas', unit: '🟥 Tarjetas rojas' },
]

function initials(name: string) {
  return name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
}

function getZoneLabel(pos: number) {
  if (pos <= 2) return 'Ascenso directo'
  if (pos <= 6) return 'Zona play-off'
  if (pos >= 19) return 'Zona descenso'
  return 'Zona media'
}

function GoalsBar({
  value,
  max,
  variant,
}: {
  value: number
  max: number
  variant: 'black' | 'red'
}) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0
  return (
    <div className="mt-1.5 h-[8px] overflow-hidden rounded-full bg-[var(--bg-mid)]">
      <div
        className={`h-full rounded-full ${variant === 'black' ? 'bg-[var(--black)]' : 'bg-[var(--red)]'} ${widthPercent(pct)}`}
      />
    </div>
  )
}

function Leaderboard({ leaders, seasonLabel }: { leaders: LeadersMap; seasonLabel: string }) {
  const [activeKey, setActiveKey] = useState('goals')
  const visibleKeys = LB_KEYS.filter(({ key }) => leaders[key]?.leaders?.length)
  if (visibleKeys.length === 0) return null
  const active = visibleKeys.find((k) => k.key === activeKey) ?? visibleKeys[0]
  const cat = leaders[active.key]
  const top = cat?.leaders[0]
  const rest = cat?.leaders.slice(1) ?? []
  const max = top?.value ?? 1

  return (
    <div className="overflow-hidden rounded-[18px] border border-[var(--border)] bg-[var(--white)]">
      {/* Tabs — scrollable */}
      <div className="flex overflow-x-auto border-b border-[var(--border)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {visibleKeys.map(({ key, label }) => (
          <button
            type="button"
            key={key}
            onClick={() => setActiveKey(key)}
            className={[
              'relative shrink-0 px-4 py-3.5 font-display text-[11px] font-bold uppercase tracking-wide transition-colors',
              key === active.key
                ? 'text-[var(--black)] after:absolute after:bottom-0 after:left-3 after:right-3 after:h-[3px] after:rounded-t-[3px] after:bg-[var(--red)] after:content-[""]'
                : 'text-[var(--muted)]',
            ].join(' ')}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="p-4">
        <div className="mb-3 flex items-baseline justify-between">
          <h3 className="font-display text-[20px] font-black uppercase tracking-tight text-[var(--black)]">
            {active.unit}
          </h3>
          <span className="font-display text-[10px] font-bold uppercase tracking-widest text-[var(--muted)]">
            {seasonLabel}
          </span>
        </div>

        {/* Featured #1 */}
        {top && (
          <div className="relative mb-3 flex items-center gap-3 overflow-hidden rounded-[12px] bg-[var(--black)] p-4">
            <div className="absolute right-0 top-0 h-full w-24 opacity-[0.06] bg-[repeating-linear-gradient(-45deg,#fff_0_10px,transparent_10px_20px)]" />
            <span className="relative font-display text-[18px] font-black text-[var(--red)]">
              1
            </span>
            <div className="relative flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-[var(--red)] bg-[#1c1c1c]">
              {top.photo ? (
                <Image
                  src={top.photo}
                  alt={top.name}
                  fill
                  sizes="48px"
                  className="object-cover object-top"
                />
              ) : (
                <span className="font-display text-[15px] font-black text-white">
                  {initials(top.name)}
                </span>
              )}
            </div>
            <div className="relative min-w-0 flex-1">
              <p className="truncate font-display text-[17px] font-black uppercase tracking-tight text-white">
                {top.name}
              </p>
            </div>
            <span className="relative font-display text-[44px] font-black leading-none text-white">
              {top.value}
            </span>
          </div>
        )}

        {/* Rows 2–5 */}
        <div className="flex flex-col">
          {rest.map((r, i) => (
            <div
              key={i}
              className="flex items-center gap-3 border-b border-[var(--border)] py-3 last:border-0"
            >
              <span className="w-5 shrink-0 text-center font-display text-[13px] font-black text-[var(--muted)]">
                {i + 2}
              </span>
              <div className="relative flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[var(--border)] bg-[var(--bg-mid)]">
                {r.photo ? (
                  <Image
                    src={r.photo}
                    alt={r.name}
                    fill
                    sizes="36px"
                    className="object-cover object-top"
                  />
                ) : (
                  <span className="font-display text-[11px] font-black text-[var(--muted)]">
                    {initials(r.name)}
                  </span>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-display text-[13px] font-bold uppercase tracking-tight text-[var(--black)]">
                  {r.name}
                </p>
                <div className="mt-1.5 h-[5px] overflow-hidden rounded-full bg-[var(--bg-mid)]">
                  <div
                    className={`h-full rounded-full bg-[var(--black)] ${widthPercent((r.value / max) * 100)}`}
                  />
                </div>
              </div>
              <span className="w-10 shrink-0 text-right font-display text-[20px] font-black text-[var(--black)]">
                {r.value}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export function EstadisticasTab({
  ceuta,
  ceutaPrevious,
  form,
  leaders,
  previousLeaders,
}: {
  ceuta: StandingEntry | null
  ceutaPrevious?: StandingEntry | null
  form: string[]
  leaders: LeadersMap | null
  previousLeaders?: LeadersMap | null
}) {
  const [season, setSeason] = useState<'2526' | '2627'>('2627')

  const activeCeuta = season === '2627' ? ceuta : (ceutaPrevious ?? null)
  const activeLeaders = season === '2627' ? leaders : (previousLeaders ?? leaders)
  const activeForm = season === '2627' ? form : []

  /* ─── temporada sin partidos disputados aún ─── */
  if (!activeCeuta || (activeCeuta.played ?? 0) === 0) {
    return (
      <div className="pb-8">
        {/* Season chips */}
        <div className="chips chips-center mb-4 mt-1 px-3">
          <button
            type="button"
            className={`chip ${season === '2627' ? 'active' : ''}`}
            aria-pressed={season === '2627'}
            onClick={() => setSeason('2627')}
          >
            Temp. 26/27
          </button>
          <button
            type="button"
            className={`chip ${season === '2526' ? 'active' : ''}`}
            aria-pressed={season === '2526'}
            onClick={() => setSeason('2526')}
          >
            Temp. 25/26
          </button>
        </div>

        {/* Pre-season hero */}
        <div className="relative mx-3 overflow-hidden rounded-[16px] bg-[var(--black)] p-6 shadow-[6px_6px_0_var(--red)]">
          <div className="pointer-events-none absolute right-0 top-0 h-full w-40 opacity-[0.06] [background:repeating-linear-gradient(-45deg,#fff_0_16px,transparent_16px_32px)] [clip-path:polygon(60px_0,100%_0,100%_100%,0_100%)]" />
          <div className="relative">
            <p className="font-display text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--red)]">
              Temporada {season === '2627' ? '2026–27' : '2025–26'}
            </p>
            <h2 className="mt-2 font-display text-[36px] font-black uppercase leading-[0.92] text-white">
              LA NUEVA
              <br />
              <span className="text-ceuta-red">TEMPORADA</span>
              <br />
              ESTÁ A PUNTO.
            </h2>
            <p className="mt-3 text-[13px] leading-relaxed text-white/70">
              Todavía no se ha disputado ningún partido oficial. En cuanto ruede el balón verás el
              balance jornada a jornada.
            </p>
            <button
              type="button"
              onClick={() => setSeason(season === '2627' ? '2526' : '2627')}
              className="mt-5 flex items-center gap-2 rounded-[10px] bg-[var(--red)] px-5 py-3 font-display text-[12px] font-bold uppercase tracking-wide text-white"
            >
              Ver balance de la {season === '2627' ? '25/26' : '26/27'}
            </button>
          </div>
        </div>
      </div>
    )
  }

  /* ─── temporada con partidos disputados ─── */
  const c = activeCeuta
  const gfMax = Math.max(c?.goalsFor ?? 0, c?.goalsAgainst ?? 0, 1)
  const totalGames = c?.played ?? 0
  // WDL: Victoria=blanco, Empate=negro, Derrota=rojo (--win/--draw/--loss)
  const lossPct = totalGames > 0 ? ((c?.lost ?? 0) / totalGames) * 360 : 0
  const wdPct = totalGames > 0 ? (((c?.lost ?? 0) + (c?.drawn ?? 0)) / totalGames) * 360 : 0

  const goalDiffStr = c
    ? c.goalDifference > 0
      ? `+${c.goalDifference}`
      : String(c.goalDifference)
    : '—'

  // Protagonistas: top scorer, top assister, top keeper
  const al = activeLeaders
  const topScorer = al?.goals?.leaders?.[0] ?? null
  const topAssist = al?.assists?.leaders?.[0] ?? null
  const topKeeper = al?.saves?.leaders?.[0] ?? null

  const protagonistas = [
    topScorer && {
      label: 'Máximo goleador',
      sub: `${topScorer.value} goles`,
      player: topScorer,
      gold: true,
    },
    topAssist && {
      label: 'Máx. asistente',
      sub: `${topAssist.value} asistencias`,
      player: topAssist,
      gold: false,
    },
    topKeeper && {
      label: 'La muralla',
      sub: `${topKeeper.value} paradas`,
      player: topKeeper,
      gold: false,
    },
  ].filter(Boolean) as { label: string; sub: string; player: typeof topScorer; gold: boolean }[]

  return (
    <div className="pb-8">
      {/* ── Season chips ── */}
      <div className="chips chips-center mb-4 mt-1 px-3">
        <button
          type="button"
          className={`chip ${season === '2627' ? 'active' : ''}`}
          aria-pressed={season === '2627'}
          onClick={() => setSeason('2627')}
        >
          Temp. 26/27
        </button>
        <button
          type="button"
          className={`chip ${season === '2526' ? 'active' : ''}`}
          aria-pressed={season === '2526'}
          onClick={() => setSeason('2526')}
        >
          Temp. 25/26
        </button>
      </div>

      <div className="flex flex-col gap-3 px-3">
        {/* ── HERO SUMMARY CARD ── */}
        <div className="relative overflow-hidden rounded-[16px] bg-[var(--black)] p-5 shadow-[6px_6px_0_var(--red)]">
          <div className="pointer-events-none absolute right-0 top-0 h-full w-36 opacity-[0.06] [background:repeating-linear-gradient(-45deg,#fff_0_12px,transparent_12px_24px)]" />
          <div className="relative">
            {/* Position */}
            <div className="flex items-end gap-3">
              <span className="font-display text-[80px] font-black leading-[0.85] text-white">
                {c?.position ?? '—'}
                <sup className="align-super text-[30px]">º</sup>
              </span>
              <div className="pb-2">
                <p className="font-display text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--gold)]">
                  {c ? getZoneLabel(c.position) : ''}
                </p>
                <p className="mt-0.5 text-[12px] text-white/50">
                  Liga Hypermotion · Temp. {season === '2627' ? '26/27' : '25/26'}
                </p>
              </div>
            </div>

            {/* Mini stats */}
            <div className="mt-4 grid grid-cols-3 gap-2">
              {[
                { v: c?.played ?? '—', l: 'Jugados' },
                { v: c?.won ?? '—', l: 'Victorias' },
                { v: c?.lost ?? '—', l: 'Derrotas' },
              ].map(({ v, l }) => (
                <div key={l} className="rounded-[10px] bg-white/[0.06] p-3">
                  <span className="block font-display text-[24px] font-black leading-none text-white">
                    {v}
                  </span>
                  <span className="mt-1 block font-display text-[9px] font-bold uppercase tracking-[0.1em] text-white/50">
                    {l}
                  </span>
                </div>
              ))}
            </div>

            {/* Points */}
            <div className="mt-4 flex items-baseline gap-2 border-t border-white/[0.12] pt-4">
              <span className="font-display text-[40px] font-black leading-none text-white">
                {c?.points ?? '—'}
              </span>
              <span className="font-display text-[12px] font-bold uppercase tracking-[0.14em] text-white/55">
                Puntos
              </span>
            </div>
          </div>
        </div>

        {/* ── WDL + GOALS (2 col) ── */}
        <div className="grid grid-cols-2 gap-3">
          {/* WDL card */}
          <div className="rounded-[14px] border border-[var(--border)] bg-[var(--white)] p-4">
            <p className="mb-3 font-display text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--muted)]">
              Resultados · {c?.played ?? 0} PJ
            </p>

            {/* Donut: derrota=rojo, empate=negro, victoria=borde-suave (blanco puro sería invisible sobre fondo blanco) */}
            <div className="relative mx-auto mb-4 size-[90px]">
              {/* Ring as SVG arcs, starting at the top and going clockwise:
                  defeats, then draws, then the rest (wins) in the soft border colour. */}
              <svg
                viewBox="0 0 90 90"
                className="absolute inset-0 size-full -rotate-90"
                aria-hidden="true"
              >
                <circle
                  cx="45"
                  cy="45"
                  r="38"
                  fill="none"
                  strokeWidth="14"
                  className="stroke-[var(--border)]"
                />
                <circle
                  cx="45"
                  cy="45"
                  r="38"
                  fill="none"
                  strokeWidth="14"
                  className="stroke-[var(--loss)]"
                  strokeDasharray={`${(lossPct / 360) * RING} ${RING}`}
                />
                <circle
                  cx="45"
                  cy="45"
                  r="38"
                  fill="none"
                  strokeWidth="14"
                  className="stroke-[var(--draw)]"
                  strokeDasharray={`${((wdPct - lossPct) / 360) * RING} ${RING}`}
                  strokeDashoffset={-(lossPct / 360) * RING}
                />
              </svg>
              <div className="absolute inset-[14px] flex flex-col items-center justify-center rounded-full bg-white">
                <span className="font-display text-[20px] font-black leading-none">
                  {c?.played ?? 0}
                </span>
                <span className="font-display text-[7px] font-bold uppercase tracking-[0.1em] text-[var(--muted)]">
                  PJ
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              {[
                {
                  label: 'Victorias',
                  val: c?.won ?? 0,
                  tone: 'bg-[var(--win)] border-[1.5px] border-solid border-[var(--black)]',
                },
                { label: 'Empates', val: c?.drawn ?? 0, tone: 'bg-[var(--draw)]' },
                { label: 'Derrotas', val: c?.lost ?? 0, tone: 'bg-[var(--loss)]' },
              ].map(({ label, val, tone }) => (
                <div key={label} className="flex items-center gap-2">
                  <span className={`size-[9px] shrink-0 rounded-[2px] ${tone}`} />
                  <span className="flex-1 font-display text-[11px] font-bold uppercase tracking-wide text-[var(--black)]">
                    {label}
                  </span>
                  <span className="font-display text-[15px] font-black">{val}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Goals card */}
          <div className="rounded-[14px] border border-[var(--border)] bg-[var(--white)] p-4">
            <p className="mb-3 font-display text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--muted)]">
              Goles
            </p>

            <div className="mb-2">
              <div className="flex items-baseline justify-between">
                <span className="font-display text-[10px] font-bold uppercase tracking-wide text-[var(--muted)]">
                  A favor
                </span>
                <span className="font-display text-[20px] font-black">{c?.goalsFor ?? 0}</span>
              </div>
              <GoalsBar value={c?.goalsFor ?? 0} max={gfMax} variant="black" />
            </div>

            <div className="mb-2">
              <div className="flex items-baseline justify-between">
                <span className="font-display text-[10px] font-bold uppercase tracking-wide text-[var(--muted)]">
                  En contra
                </span>
                <span className="font-display text-[20px] font-black">{c?.goalsAgainst ?? 0}</span>
              </div>
              <GoalsBar value={c?.goalsAgainst ?? 0} max={gfMax} variant="red" />
            </div>

            <div className="mt-3 flex items-baseline justify-between border-t border-[var(--border)] pt-3">
              <span className="font-display text-[10px] font-bold uppercase tracking-[0.1em] text-[var(--muted)]">
                Diferencia
              </span>
              <span
                className={`font-display text-[22px] font-black ${(c?.goalDifference ?? 0) >= 0 ? 'text-[var(--black)]' : 'text-[var(--red)]'}`}
              >
                {goalDiffStr}
              </span>
            </div>
          </div>
        </div>

        {/* ── FORM CARD ── */}
        {activeForm.length > 0 && (
          <div className="flex items-center gap-4 rounded-[14px] border border-[var(--border)] bg-[var(--white)] px-4 py-4">
            <div>
              <p className="mb-2.5 font-display text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--muted)]">
                Últimos 5
              </p>
              <div className="flex gap-1.5">
                {activeForm.slice(-5).map((f, i) => {
                  const label = f === 'W' ? 'V' : f === 'L' ? 'D' : 'E'
                  return (
                    <div
                      key={i}
                      className={`form-pill ${f} flex size-9 items-center justify-center rounded-[8px] font-display text-[14px] font-black`}
                    >
                      {label}
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        )}

        {/* ── PROTAGONISTAS ── */}
        {protagonistas.length > 0 && (
          <>
            <div className="mt-2 flex items-center gap-2.5">
              <span className="size-[13px] shrink-0 rounded-[3px] bg-[var(--black)]" />
              <span className="font-display text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--black)]">
                Los protagonistas de la 25/26
              </span>
            </div>

            <div className="flex flex-col gap-3">
              {protagonistas.map(({ label, sub, player, gold }) => (
                <div
                  key={label}
                  className={`relative flex items-center gap-4 overflow-hidden rounded-[14px] border bg-[var(--white)] p-4 ${gold ? 'border-[var(--gold)]' : 'border-[var(--border)]'}`}
                >
                  {/* Left accent bar */}
                  <span
                    className={`absolute left-0 top-0 h-full w-[5px] ${gold ? 'bg-[var(--gold)]' : 'bg-[var(--red)]'}`}
                  />

                  {/* Avatar */}
                  <div
                    className={`relative ml-2 flex size-[56px] shrink-0 items-center justify-center overflow-hidden rounded-full border-2 bg-[var(--bg-mid)] ${gold ? 'border-[var(--gold)]' : 'border-[var(--border)]'}`}
                  >
                    {player?.photo ? (
                      <Image
                        src={player.photo}
                        alt={player.name}
                        fill
                        sizes="56px"
                        className="object-cover object-top"
                      />
                    ) : (
                      <span className="font-display text-[18px] font-black text-[var(--muted)]">
                        {initials(player?.name ?? '')}
                      </span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p
                      className={`font-display text-[10px] font-bold uppercase tracking-[0.14em] ${gold ? 'text-ceuta-gold-dark' : 'text-[var(--red)]'}`}
                    >
                      {label}
                    </p>
                    <p className="truncate font-display text-[19px] font-black uppercase leading-tight text-[var(--black)]">
                      {player?.name ?? '—'}
                    </p>
                    <p className="text-[11px] text-[var(--muted)]">{sub}</p>
                  </div>

                  <div className="shrink-0 text-right">
                    <span className="block font-display text-[42px] font-black leading-none text-[var(--black)]">
                      {player?.value ?? '—'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* ── LEADERBOARD ── */}
        {activeLeaders && (
          <>
            <div className="mt-2 flex items-center gap-2.5">
              <span className="size-[13px] shrink-0 rounded-[3px] bg-[var(--red)]" />
              <span className="font-display text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--red)]">
                Rankings individuales
              </span>
            </div>
            <Leaderboard
              leaders={activeLeaders}
              seasonLabel={`Temp. ${season === '2627' ? '26/27' : '25/26'}`}
            />
          </>
        )}

        {!activeLeaders && (
          <p className="py-6 text-center font-display text-[10px] uppercase tracking-widest text-[var(--muted)]">
            No hay estadísticas disponibles
          </p>
        )}
      </div>
    </div>
  )
}
