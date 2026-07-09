'use client'

import { useEffect, useRef, useState } from 'react'

// ─── config ────────────────────────────────────────────────────────────────
const FLIP_MS    = 80
const SHUFFLE_N  = 10
const STAGGER_MS = 45
const CHARSET    = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ#@!%&+='
const CARD_W     = 36
const CARD_H     = 54

// Delay before the second row (CABALLA) starts shuffling.
// First row settles at: SHUFFLE_N * FLIP_MS + 6 letters * STAGGER_MS + FLIP_MS
const ROW1_SETTLE = SHUFFLE_N * FLIP_MS + 6 * STAGGER_MS + FLIP_MS + 60
const ROW2_DELAY  = ROW1_SETTLE + 300   // 300ms gap after ORGULLO settles

function rand() {
  return CHARSET[Math.floor(Math.random() * CHARSET.length)]
}

// ─── FlapHalf ──────────────────────────────────────────────────────────────
// Character centered in CARD_H, overflow:hidden clips to top or bottom half.
function FlapHalf({
  char, which, bg, animKey, animating,
}: {
  char: string
  which: 'top' | 'bot'
  bg: string
  animKey: number
  animating: boolean
}) {
  const isTop = which === 'top'

  const outerStyle: React.CSSProperties = {
    position: 'absolute',
    left: 0, right: 0,
    height: '50%',
    overflow: 'hidden',
    background: bg,
    borderRadius: isTop ? '5px 5px 0 0' : '0 0 5px 5px',
    ...(isTop ? { top: 0 } : { bottom: 0 }),
    ...(animating ? {
      transformOrigin: isTop ? 'bottom center' : 'top center',
      willChange: 'transform',
      zIndex: 10,
      ...(isTop
        ? { animation: `sfTopFold ${FLIP_MS * 0.5}ms ease-in forwards` }
        : {
            transform: 'rotateX(-90deg)',
            animation: `sfBotReveal ${FLIP_MS * 0.55}ms cubic-bezier(0.15,1.4,0.5,1) ${FLIP_MS * 0.42}ms both`,
          }),
    } : {}),
  }

  const innerStyle: React.CSSProperties = {
    position: 'absolute',
    left: 0, right: 0,
    height: CARD_H,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    ...(isTop ? { top: 0 } : { bottom: 0 }),
  }

  return (
    <div key={animating ? animKey : undefined} style={outerStyle}>
      <div style={innerStyle}>
        <span
          className="font-display font-black text-white leading-none select-none"
          style={{ fontSize: 31, letterSpacing: '-0.01em' }}
        >
          {char}
        </span>
      </div>
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: animating
            ? isTop
              ? 'linear-gradient(to bottom, transparent 20%, rgba(0,0,0,0.65) 100%)'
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
  const settledRef              = useRef(' ')

  useEffect(() => {
    const queue = Array.from({ length: SHUFFLE_N }, rand)
    queue.push(target)
    let i = 0
    let alive = true

    function flip() {
      if (!alive || i >= queue.length) return
      const next = queue[i++]

      setPrev(settledRef.current)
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
    return () => { alive = false; clearTimeout(t) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, startDelay])

  return (
    <div
      className="relative shrink-0"
      style={{ width: CARD_W, height: CARD_H, perspective: '360px' }}
    >
      <div
        className="absolute inset-0 rounded-[5px]"
        style={{
          background: '#0C0C0C',
          boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.07), 0 4px 14px rgba(0,0,0,0.55)',
        }}
      />
      <FlapHalf char={settled} which="top" bg="#101010" animKey={0} animating={false} />
      <FlapHalf char={settled} which="bot" bg="#0A0A0A" animKey={0} animating={false} />
      {flipping && (
        <>
          <FlapHalf char={prev}     which="top" bg="#101010" animKey={animKey} animating />
          <FlapHalf char={incoming} which="bot" bg="#0A0A0A" animKey={animKey} animating />
        </>
      )}
      {/* red hinge */}
      <div
        className="absolute inset-x-0 z-20 pointer-events-none"
        style={{
          top: '50%', height: 2,
          background: 'var(--red)',
          transform: 'translateY(-50%)',
          boxShadow: '0 0 5px rgba(220,38,38,0.6)',
        }}
      />
    </div>
  )
}

// ─── SplitFlapWord ─────────────────────────────────────────────────────────
function SplitFlapWord({ word, globalDelay = 0 }: { word: string; globalDelay?: number }) {
  return (
    <div className="flex" style={{ gap: 4 }}>
      {word.split('').map((ch, i) => (
        <SplitFlapChar
          key={i}
          target={ch}
          startDelay={globalDelay + i * STAGGER_MS}
        />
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
  // Hide HTML pre-loader
  useEffect(() => {
    const el = document.getElementById('html-loader')
    if (!el) return
    el.style.opacity = '0'
    el.style.pointerEvents = 'none'
  }, [])

  // Fade-out callback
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
      {/* ── Escudo + arc spinner ──────────────────────────────────── */}
      <div style={{ position: 'relative', width: 120, height: 120 }}>
        <svg
          width="120" height="120" viewBox="0 0 120 120"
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

      {/* ── Dos pisos de split-flap ───────────────────────────────── */}
      <div className="flex flex-col items-center" style={{ gap: 12 }}>
        <div
          className="flex flex-col rounded-[10px] px-[10px] py-[10px]"
          style={{
            gap: 5,
            background: '#181818',
            boxShadow: '0 8px 32px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.05)',
          }}
        >
          {/* Piso 1 — ORGULLO, arranca de inmediato */}
          <SplitFlapWord word="ORGULLO" globalDelay={0} />

          {/* Separador físico entre pisos */}
          <div
            className="rounded-full"
            style={{ height: 2, background: 'rgba(255,255,255,0.06)' }}
          />

          {/* Piso 2 — CABALLA, arranca cuando ORGULLO está settled */}
          <SplitFlapWord word="CABALLA" globalDelay={ROW2_DELAY} />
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
