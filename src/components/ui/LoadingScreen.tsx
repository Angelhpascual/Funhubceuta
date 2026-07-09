'use client'

import { useEffect, useRef, useState } from 'react'

// ─── config ────────────────────────────────────────────────────────────────
const FLIP_MS    = 80
const SHUFFLE_N  = 11
const STAGGER_MS = 48
const HOLD_MS    = 1900
const CHARSET    = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ#@!%&+='
const WORDS      = ['ORGULLO', 'CABALLA'] as const
// Card geometry
const CARD_W     = 36   // px
const CARD_H     = 54   // px

function rand() {
  return CHARSET[Math.floor(Math.random() * CHARSET.length)]
}

// ─── Flap half ─────────────────────────────────────────────────────────────
// The trick: character is centered in the FULL card height (CARD_H),
// and `overflow:hidden` clips to the top or bottom half.
// This guarantees an exact 50/50 split regardless of font metrics.
function FlapHalf({
  char,
  which,
  bg,
  animKey,
  animating,
}: {
  char: string
  which: 'top' | 'bot'
  bg: string
  animKey: number
  animating: boolean
}) {
  const isTop = which === 'top'

  const containerStyle: React.CSSProperties = {
    position: 'absolute',
    left: 0,
    right: 0,
    height: '50%',
    overflow: 'hidden',
    background: bg,
    borderRadius: isTop ? '5px 5px 0 0' : '0 0 5px 5px',
    ...(isTop ? { top: 0 } : { bottom: 0 }),
    ...(animating
      ? {
          transformOrigin: isTop ? 'bottom center' : 'top center',
          ...(isTop
            ? {
                animation: `sfTopFold ${FLIP_MS * 0.5}ms ease-in forwards`,
              }
            : {
                transform: 'rotateX(-90deg)',
                animation: `sfBotReveal ${FLIP_MS * 0.55}ms cubic-bezier(0.15,1.4,0.5,1) ${FLIP_MS * 0.42}ms both`,
              }),
          willChange: 'transform',
          zIndex: 10,
        }
      : {}),
  }

  // Inner wrapper fills FULL card height so the char is centered across
  // the whole card — the outer clip then exposes only the relevant half.
  const innerStyle: React.CSSProperties = {
    position: 'absolute',
    left: 0,
    right: 0,
    height: CARD_H,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    ...(isTop ? { top: 0 } : { bottom: 0 }),
  }

  return (
    <div key={animating ? animKey : undefined} style={containerStyle}>
      <div style={innerStyle}>
        <span
          className="font-display font-black text-white leading-none select-none"
          style={{ fontSize: 31, letterSpacing: '-0.01em' }}
        >
          {char}
        </span>
      </div>
      {/* shadow overlay for tactile depth */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: animating
            ? isTop
              ? 'linear-gradient(to bottom, transparent 20%, rgba(0,0,0,0.7) 100%)'
              : 'linear-gradient(to top, transparent 20%, rgba(255,255,255,0.04) 100%)'
            : isTop
            ? 'linear-gradient(to bottom, rgba(255,255,255,0.04) 0%, transparent 100%)'
            : undefined,
        }}
      />
    </div>
  )
}

// ─── SplitFlapChar ─────────────────────────────────────────────────────────
function SplitFlapChar({ target, startDelay }: { target: string; startDelay: number }) {
  const [settled, setSettled]   = useState(' ')
  const [prev, setPrev]         = useState(' ')
  const [incoming, setIncoming] = useState(' ')
  const [animKey, setAnimKey]   = useState(0)
  const [flipping, setFlipping] = useState(false)
  // ref keeps settled in sync inside the closure (avoids stale capture)
  const settledRef = useRef(' ')

  useEffect(() => {
    const queue = Array.from({ length: SHUFFLE_N }, rand)
    queue.push(target)
    let i = 0
    let alive = true

    function flip() {
      if (!alive || i >= queue.length) return
      const next = queue[i++]

      setPrev(settledRef.current)  // always the current value, never stale
      setIncoming(next)
      setAnimKey((k) => k + 1)
      setFlipping(true)

      const half = setTimeout(() => {
        if (!alive) return
        settledRef.current = next
        setSettled(next)
      }, FLIP_MS * 0.52)

      const full = setTimeout(() => {
        if (!alive) return
        setFlipping(false)
        if (i < queue.length) setTimeout(flip, 6)
      }, FLIP_MS)

      return () => { clearTimeout(half); clearTimeout(full) }
    }

    const t = setTimeout(flip, startDelay)
    return () => {
      alive = false
      clearTimeout(t)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, startDelay])

  return (
    <div
      className="relative shrink-0"
      style={{ width: CARD_W, height: CARD_H, perspective: '360px' }}
    >
      {/* ── Card chassis ──────────────────────────────────────────────── */}
      <div
        className="absolute inset-0 rounded-[5px]"
        style={{
          background: '#0C0C0C',
          boxShadow:
            'inset 0 0 0 1px rgba(255,255,255,0.07), 0 4px 14px rgba(0,0,0,0.55)',
        }}
      />

      {/* ── Static halves (show `settled`) ────────────────────────────── */}
      <FlapHalf char={settled} which="top" bg="#101010" animKey={0} animating={false} />
      <FlapHalf char={settled} which="bot" bg="#0A0A0A" animKey={0} animating={false} />

      {/* ── Animated flaps (transition prev → incoming) ────────────────  */}
      {flipping && (
        <>
          <FlapHalf char={prev}     which="top" bg="#101010" animKey={animKey} animating />
          <FlapHalf char={incoming} which="bot" bg="#0A0A0A" animKey={animKey} animating />
        </>
      )}

      {/* ── Red hinge line ─────────────────────────────────────────────── */}
      <div
        className="absolute inset-x-0 z-20 pointer-events-none"
        style={{
          top: '50%',
          height: 2,
          background: 'var(--red)',
          transform: 'translateY(-50%)',
          boxShadow: '0 0 5px rgba(220,38,38,0.6)',
        }}
      />
    </div>
  )
}

// ─── SplitFlapWord ─────────────────────────────────────────────────────────
function SplitFlapWord({ word }: { word: string }) {
  return (
    <div className="flex" style={{ gap: 4 }}>
      {word.split('').map((ch, i) => (
        <SplitFlapChar key={i} target={ch} startDelay={i * STAGGER_MS} />
      ))}
    </div>
  )
}

// ─── LoadingScreen ─────────────────────────────────────────────────────────
export function LoadingScreen({
  fadeOut,
  onFadeOutDone,
}: {
  fadeOut?: boolean
  onFadeOutDone?: () => void
}) {
  const [wordIdx, setWordIdx]   = useState(0)
  const [renderKey, setRenderKey] = useState(0)

  // Hide the HTML pre-loader
  useEffect(() => {
    const el = document.getElementById('html-loader')
    if (!el) return
    el.style.opacity = '0'
    el.style.pointerEvents = 'none'
  }, [])

  // Cycle words: wait for all letters to settle, hold, then flip next word
  useEffect(() => {
    const settleTime = SHUFFLE_N * FLIP_MS + (WORDS[wordIdx].length - 1) * STAGGER_MS + FLIP_MS + 80
    const t = setTimeout(() => {
      setWordIdx((i) => (i + 1) % WORDS.length)
      setRenderKey((k) => k + 1)
    }, settleTime + HOLD_MS)
    return () => clearTimeout(t)
  }, [renderKey, wordIdx])

  // Fade-out
  useEffect(() => {
    if (!fadeOut) return
    const t = setTimeout(() => onFadeOutDone?.(), 600)
    return () => clearTimeout(t)
  }, [fadeOut, onFadeOutDone])

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'var(--white)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 999,
        gap: 36,
        transition: 'opacity 0.5s ease',
        opacity: fadeOut ? 0 : 1,
        pointerEvents: fadeOut ? 'none' : 'auto',
      }}
    >
      {/* ── Escudo + arc spinner ─────────────────────────────────────── */}
      <div style={{ position: 'relative', width: 120, height: 120 }}>
        <svg
          width="120"
          height="120"
          viewBox="0 0 120 120"
          style={{ position: 'absolute', inset: 0, animation: 'spin 1.4s linear infinite' }}
        >
          <circle cx="60" cy="60" r="52" fill="none" stroke="var(--bg-mid)" strokeWidth="4" />
          <circle
            cx="60" cy="60" r="52"
            fill="none" stroke="var(--red)" strokeWidth="4"
            strokeLinecap="round" strokeDasharray="326" strokeDashoffset="245"
            style={{ transformOrigin: '60px 60px', animation: 'arc 1.4s ease-in-out infinite' }}
          />
        </svg>
        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/escudo.webp" alt="AD Ceuta" style={{ width: 68, height: 68, objectFit: 'contain' }} />
        </div>
      </div>

      {/* ── Split-flap panel ─────────────────────────────────────────── */}
      <div className="flex flex-col items-center" style={{ gap: 12 }}>
        <div
          className="rounded-[10px] px-[10px] py-[10px]"
          style={{
            background: '#181818',
            boxShadow: '0 8px 32px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.05)',
          }}
        >
          <SplitFlapWord key={renderKey} word={WORDS[wordIdx]} />
        </div>

        <p
          className="font-display font-bold uppercase text-ceuta-red"
          style={{ fontSize: 9, letterSpacing: '0.22em' }}
        >
          AD CEUTA FC
        </p>
      </div>

      <style>{`
        @keyframes spin {
          from { transform: rotate(-90deg); }
          to   { transform: rotate(270deg); }
        }
        @keyframes arc {
          0%   { stroke-dashoffset: 310; }
          50%  { stroke-dashoffset: 80; }
          100% { stroke-dashoffset: 310; }
        }
        @keyframes sfTopFold {
          from { transform: rotateX(0deg); }
          to   { transform: rotateX(90deg); }
        }
        @keyframes sfBotReveal {
          from { transform: rotateX(-90deg); }
          to   { transform: rotateX(0deg); }
        }
      `}</style>
    </div>
  )
}
