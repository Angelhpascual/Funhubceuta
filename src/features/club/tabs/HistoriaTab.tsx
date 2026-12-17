'use client'

import { proxyImage } from '@/lib/proxyImage'
import {
  CalendarDays,
  Flag,
  Heart,
  Landmark,
  MapPin,
  Shield,
  Trophy,
  Users,
  type LucideIcon,
} from 'lucide-react'

const HISTORY = [
  {
    year: '1956',
    title: 'Fundación del Club',
    desc: 'El 9 de julio de 1956 nace el Club Atlético de Ceuta, fusión entre la S.D. Ceuta y el Atlético de Tetuán. En una ciudad donde conviven desde siempre cuatro culturas —cristiana, musulmana, judía e hindú— el fútbol se convierte desde el primer día en el lenguaje común que une a todos.',
    tone: 'key',
    icon: Flag,
  },
  {
    year: '1960',
    title: 'Mejor clasificación histórica en 2ª',
    desc: 'Subcampeones de Segunda División en 1960–61, con una plantilla que refleja ya el mosaico humano ceutí. Disputan la promoción a Primera ante el Elche CF, quedándose a un paso del sueño.',
    tone: '',
    icon: Trophy,
  },
  {
    year: '1968',
    title: 'Décadas de resistencia',
    desc: 'El club oscila entre Tercera y Segunda B durante décadas, pero el Murube nunca deja de llenarse. Cristianos, musulmanes, judíos e hindúes se funden en las gradas con una sola voz: la del fútbol caballa.',
    tone: '',
    icon: Heart,
  },
  {
    year: '2013',
    title: 'Refundación como AD Ceuta FC',
    desc: 'Tras la disolución del club anterior por deudas en 2012, la ciudad entera —con toda su diversidad cultural— se vuelca para refundar el proyecto. Nace la AD Ceuta FC, heredera de colores, escudo y del espíritu plural que define a Ceuta.',
    tone: 'key',
    icon: Shield,
  },
  {
    year: '2021',
    title: 'Ascenso a Segunda RFEF',
    desc: 'Un gol de Misfutt en el minuto 89 frente al Xerez CD lleva a Ceuta a Segunda RFEF. La celebración recorre los barrios de toda la ciudad, donde cuatro culturas comparten la misma alegría.',
    tone: '',
    icon: Trophy,
  },
  {
    year: '2022',
    title: 'Salto a Primera Federación y noche ante el Barça',
    desc: 'Play-off ganado ante Navalcarnero (2–0) y salto a la 3ª categoría nacional. En Copa del Rey eliminan a Ibiza y al Elche antes de medirse al FC Barcelona: una noche que paraliza a toda la ciudad, de la medina al barrio del Príncipe.',
    tone: '',
    icon: Landmark,
  },
  {
    year: '2025',
    title: 'Ascenso histórico a Segunda División',
    desc: 'El 11 de mayo de 2025, victoria 1–2 en Fuenlabrada y regreso al fútbol profesional tras 57 años. Las calles de Ceuta se llenan: musulmanes, cristianos, judíos e hindúes celebran juntos el mayor logro deportivo de la ciudad.',
    tone: 'gold',
    icon: Trophy,
  },
  {
    year: '2026',
    title: 'Primera temporada en Segunda División',
    desc: 'La AD Ceuta FC debuta en LaLiga Hypermotion como embajadora de una ciudad única en Europa. Un club que representa a cuatro culturas en el punto donde se encuentran dos continentes.',
    tone: 'key',
    icon: CalendarDays,
  },
]

const CULTURES = [
  { symbol: '✝', label: 'Cristiana' },
  { symbol: '☪', label: 'Musulmana' },
  { symbol: '✡', label: 'Judía' },
  { symbol: 'ॐ', label: 'Hindú' },
]

const STADIUM_FACTS = [
  { num: '6.500', lbl: 'Aforo' },
  { num: '105×68', lbl: 'Dimensiones (m)' },
  { num: 'Natural', lbl: 'Césped' },
  { num: '1944', lbl: 'Inauguración' },
]

const TAGS = [
  { label: 'Los caballas', red: true, dark: false },
  { label: 'Blanquinegros', red: false, dark: true },
]

// Through the proxy, which resizes it: the original is 1600 px wide.
const MURUBE_PHOTO = `${proxyImage('https://static.elpueblodeceuta.es/clip/f2461653-947e-4115-b9e3-e53a34fc5db7_16-9-aspect-ratio_1600w_0.webp')}&w=860`

function MLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="hist-label">
      {children}
      <div className="flex-1 h-px bg-[var(--border)]" />
    </div>
  )
}

function IdentityBlock() {
  return (
    <div className="hist-identity">
      <div className="hist-identity-inner">
        <div className="hist-identity-crest">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/escudo.webp" alt="Escudo AD Ceuta" className="w-[78%] h-[78%] object-contain" />
        </div>
        <div className="hist-identity-text-col">
          <div className="hist-identity-eyebrow">
            <Users size={14} strokeWidth={2.4} />
            Identidad
          </div>
          <div className="hist-identity-title">Caballas de corazón</div>
          <div className="hist-identity-body">
            La AD Ceuta FC es el club de una ciudad única en Europa: <strong className="text-[var(--black)]">cuatro culturas</strong> —cristiana, musulmana, judía e hindú— conviven en apenas 19 km². Sus aficionados, conocidos como <strong className="text-[var(--black)]">los caballas</strong>, llenan el <strong className="text-[var(--black)]">Estadio Alfonso Murube</strong> semana a semana con una sola voz, la misma desde 1956: orgullo de ciudad.
          </div>
          <div className="hist-culture-row" aria-label="Culturas presentes en Ceuta">
            {CULTURES.map((culture) => (
              <span key={culture.label} className="hist-culture-pill">
                <span className="hist-culture-symbol" aria-hidden="true">{culture.symbol}</span>
                <span>{culture.label}</span>
              </span>
            ))}
          </div>

          <div className="hist-tags">
            {TAGS.map((t, i) => (
              <span
                key={i}
                className={`font-display text-[11px] font-bold tracking-[0.06em] uppercase px-3 py-[6px] rounded-full border-[1.5px] ${
                  t.red
                    ? 'bg-[var(--red)] border-[var(--red)] text-white'
                    : t.dark
                    ? 'bg-[var(--black)] border-[var(--black)] text-white'
                    : 'bg-white border-[var(--border)] text-[var(--black)]'
                }`}
              >
                {t.label}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

function StadiumCard() {
  return (
    <div className="border border-[var(--border)] rounded-[14px] overflow-hidden bg-white">
      <div className="hist-stadium-photo">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={MURUBE_PHOTO} alt="Estadio Alfonso Murube" loading="lazy" className="absolute inset-0 w-full h-full object-cover" />
        <div
          className="absolute inset-0"
          style={{ background: 'linear-gradient(to bottom, transparent 40%, rgba(14,14,14,0.5) 100%)' }}
        />
        <div className="hist-stadium-badge">
          <MapPin size={14} strokeWidth={2.6} />
          Murube
        </div>
      </div>
      <div className="px-4 pt-[14px] pb-4">
        <div className="hist-stadium-title">
          <Landmark size={18} strokeWidth={2.4} />
          Alfonso Murube
        </div>
        <div className="text-[12.5px] text-[var(--muted)] mt-1">Ceuta · Inaugurado en 1944</div>
        <div className="grid grid-cols-2 gap-px mt-[14px] bg-[var(--border)] border border-[var(--border)] rounded-lg overflow-hidden">
          {STADIUM_FACTS.map((f, i) => (
            <div key={i} className="bg-white px-[13px] py-[11px]">
              <div className="hist-fact-num">{f.num}</div>
              <div className="font-display text-[10px] font-bold tracking-[0.1em] uppercase text-[var(--muted)] mt-0.5">{f.lbl}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}


function Timeline() {
  return (
    <div className="hist-timeline">
      <div className="hist-tl-line" />
      {HISTORY.map((e, i) => {
        const Icon = e.icon as LucideIcon
        const dotClass = e.tone === 'key'
          ? 'bg-[var(--red)] border-[var(--red)]'
          : e.tone === 'gold'
          ? 'bg-[var(--gold)] border-[var(--gold)]'
          : 'bg-white border-[var(--muted)]'
        const yearClass = e.tone === 'key'
          ? 'text-[var(--red)]'
          : e.tone === 'gold'
          ? 'text-[var(--gold)]'
          : 'text-[var(--black)]'

        return (
          <div key={i} className={`hist-tl-item${i === HISTORY.length - 1 ? ' pb-0' : ''}`}>
            <div className={`hist-tl-dot ${dotClass}`} />
            <div className="hist-tl-kicker">
              <Icon size={14} strokeWidth={2.4} />
              <div className={`hist-tl-year ${yearClass}`}>{e.year}</div>
            </div>
            <div className="hist-tl-title">{e.title}</div>
            <div className="hist-tl-desc">{e.desc}</div>
          </div>
        )
      })}
    </div>
  )
}

export function HistoriaTab() {
  return (
    <>
      <style>{`
        /* ── HISTORIA TAB RESPONSIVE ── */
        .hist-root {
          padding: 0 16px 40px;
        }
        @media (min-width: 768px) {
          .hist-root { padding: 0 0 40px; }
        }
        .hist-hero {
          position: relative;
          background: var(--black);
          color: var(--white);
          border-radius: 0;
          overflow: hidden;
          margin: 0 -16px;
          padding: 30px 20px 26px;
          min-height: 200px;
          display: flex;
          flex-direction: column;
          justify-content: flex-end;
        }
        .hist-hero-stripes {
          position: absolute;
          top: 0; right: -30px; bottom: 0;
          width: 230px;
          background: repeating-linear-gradient(-45deg, var(--white) 0 12px, var(--black) 12px 24px);
          clip-path: polygon(70px 0, 100% 0, 100% 100%, 0 100%);
          opacity: 0.07;
          pointer-events: none;
        }
        .hist-hero-ghost {
          position: absolute;
          top: -6px; right: 14px;
          font-family: var(--font-display);
          font-weight: 900;
          font-size: 120px;
          line-height: 0.8;
          color: rgba(255,255,255,0.05);
          pointer-events: none;
          letter-spacing: -0.02em;
        }
        .hist-hero-eyebrow {
          font-family: var(--font-display);
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 0.16em;
          text-transform: uppercase;
          color: var(--red);
          display: flex;
          align-items: center;
          gap: 8px;
          position: relative;
        }
        .hist-hero-eyebrow svg {
          flex-shrink: 0;
        }
        .hist-hero-title {
          font-family: var(--font-display);
          font-weight: 900;
          font-size: 40px;
          line-height: 0.95;
          letter-spacing: -0.01em;
          text-transform: uppercase;
          margin-top: 10px;
          position: relative;
        }
        .hist-hero-sub {
          margin-top: 12px;
          font-size: 14px;
          line-height: 1.5;
          color: rgba(255,255,255,0.72);
          position: relative;
        }

        .hist-label {
          padding: 14px 0 8px;
          font-family: var(--font-display);
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 0.14em;
          text-transform: uppercase;
          color: var(--red);
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .hist-timeline {
          position: relative;
          padding-left: 30px;
        }
        .hist-tl-line {
          position: absolute;
          left: 6px; top: 8px; bottom: 8px;
          width: 2px;
          background: var(--border);
        }
        .hist-tl-item {
          position: relative;
          padding-left: 18px;
          padding-bottom: 22px;
        }
        .hist-tl-dot {
          position: absolute;
          left: -23px; top: 3px;
          width: 12px; height: 12px;
          border-radius: 50%;
          border: 3px solid;
        }
        .hist-tl-year {
          font-family: var(--font-display);
          font-weight: 900;
          font-size: 22px;
          line-height: 1;
        }
        .hist-tl-kicker {
          display: flex;
          align-items: center;
          gap: 7px;
        }
        .hist-tl-kicker svg {
          color: var(--muted);
          flex-shrink: 0;
        }
        .hist-tl-title {
          font-family: var(--font-display);
          font-weight: 700;
          font-size: 15px;
          letter-spacing: 0.02em;
          text-transform: uppercase;
          margin-top: 3px;
          color: var(--black);
        }
        .hist-tl-desc {
          font-size: 13px;
          line-height: 1.45;
          color: var(--muted);
          margin-top: 4px;
        }

        .hist-stadium-photo {
          height: 140px;
          position: relative;
          background: var(--black);
        }
        .hist-stadium-badge {
          position: absolute;
          left: 12px;
          bottom: 12px;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          border-radius: var(--r-pill);
          background: rgba(14,14,14,0.72);
          color: var(--white);
          padding: 6px 10px;
          font-family: var(--font-display);
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 0.08em;
          line-height: 1;
          text-transform: uppercase;
        }
        .hist-stadium-title {
          display: flex;
          align-items: center;
          gap: 8px;
          font-family: var(--font-display);
          font-weight: 800;
          font-size: 22px;
          line-height: 1;
          text-transform: uppercase;
        }
        .hist-stadium-title svg {
          color: var(--red);
          flex-shrink: 0;
        }
        .hist-fact-num {
          font-family: var(--font-display);
          font-weight: 800;
          font-size: 18px;
        }

        .hist-layout {
          display: flex;
          flex-direction: column;
          gap: 0;
          margin-top: 0;
        }
        .hist-sidebar {
          display: flex;
          flex-direction: column;
          gap: 14px;
          margin-top: 18px;
        }

        /* identity: mobile = soft bg card, full width */
        .hist-identity {
          margin-top: 16px;
          background: var(--bg-soft);
          border-radius: 14px;
          padding: 20px;
        }
        .hist-identity-inner {
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
        }
        .hist-identity-crest {
          width: 80px; height: 80px;
          background: var(--white);
          border: 2px solid var(--black);
          border-radius: 12px;
          display: flex; align-items: center; justify-content: center;
          box-shadow: 3px 3px 0 var(--red);
          flex-shrink: 0;
        }
        .hist-identity-text-col {
          margin-top: 14px;
        }
        .hist-identity-eyebrow {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          font-family: var(--font-display);
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 0.14em;
          text-transform: uppercase;
          color: var(--red);
        }
        .hist-identity-title {
          font-family: var(--font-display);
          font-weight: 800;
          font-size: 22px;
          text-transform: uppercase;
          margin-top: 4px;
          line-height: 1.1;
        }
        .hist-identity-body {
          font-size: 13px;
          line-height: 1.55;
          color: var(--muted);
          margin-top: 10px;
        }
        .hist-culture-row {
          display: flex;
          flex-wrap: wrap;
          justify-content: center;
          gap: 6px;
          margin-top: 14px;
        }
        .hist-culture-pill {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          border: 1px solid var(--border);
          border-radius: var(--r-pill);
          background: var(--white);
          color: var(--black);
          padding: 6px 10px;
          font-family: var(--font-display);
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 0.08em;
          line-height: 1;
          text-transform: uppercase;
        }
        .hist-culture-symbol {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 18px;
          height: 18px;
          border-radius: 50%;
          background: var(--bg-soft);
          color: var(--red);
          font-family: var(--font-display);
          font-size: 13px;
          font-weight: 800;
          line-height: 1;
        }
        .hist-tags {
          display: flex;
          gap: 6px;
          flex-wrap: wrap;
          justify-content: center;
          margin-top: 12px;
        }

        /* ── DESKTOP overrides ── */
        @media (min-width: 768px) {
          .hist-hero {
            padding: 56px 48px 52px;
            min-height: 280px;
            margin-top: 16px;
          }
          .hist-hero-stripes {
            right: -60px;
            width: 520px;
            background: repeating-linear-gradient(-45deg, var(--white) 0 16px, var(--black) 16px 32px);
            clip-path: polygon(140px 0, 100% 0, 100% 100%, 0 100%);
          }
          .hist-hero-ghost { font-size: 210px; right: 44px; }
          .hist-hero-eyebrow { font-size: 12.5px; gap: 10px; }
          .hist-hero-title { font-size: clamp(38px, 5vw, 74px); margin-top: 12px; max-width: 660px; }
          .hist-hero-sub { font-size: 16px; max-width: 540px; margin-top: 16px; }

          .hist-label { padding: 24px 0 12px; }

          .hist-tl-year { font-size: 26px; }
          .hist-tl-title { font-size: 17px; }
          .hist-tl-desc { font-size: 14px; max-width: 540px; margin-top: 5px; }
          .hist-tl-item { padding-bottom: 28px; }

          .hist-stadium-photo { height: 220px; }
          .hist-fact-num { font-size: 20px; }

          .hist-layout {
            display: grid;
            grid-template-columns: 1fr 340px;
            gap: 36px;
            align-items: start;
            margin-top: 8px;
          }
          .hist-sidebar {
            position: sticky;
            top: calc(72px + 24px);
            gap: 20px;
            margin-top: 0;
          }

          /* identity: desktop = horizontal row */
          .hist-identity {
            margin-top: 40px;
            padding: 34px 36px;
          }
          .hist-identity-inner {
            flex-direction: row;
            align-items: center;
            gap: 34px;
            text-align: left;
          }
          .hist-identity-crest {
            width: 130px; height: 130px;
            border-radius: 14px;
            box-shadow: 5px 5px 0 var(--red);
          }
          .hist-identity-text-col { margin-top: 0; }
          .hist-identity-eyebrow { font-size: 12px; }
          .hist-identity-title { font-size: 30px; line-height: 1.02; }
          .hist-identity-body { font-size: 15px; max-width: 640px; }
          .hist-tags { justify-content: flex-start; }
          .hist-culture-row { justify-content: flex-start; }
        }
      `}</style>

      <div className="hist-root">
        {/* ── HERO ── */}
        <div className="hist-hero">
          <div className="hist-hero-stripes" />
          <div className="hist-hero-ghost">1956</div>
          <div className="hist-hero-eyebrow">
            <Flag size={14} strokeWidth={2.6} />
            Orgullo caballa
          </div>
          <div className="hist-hero-title">
            70 años de <em className="not-italic text-ceuta-red">fútbol</em> en Ceuta
          </div>
          <div className="hist-hero-sub">
            Del primer balón que rodó frente al Estrecho al debut en el fútbol profesional. Esta es la historia de la AD Ceuta.
          </div>
        </div>

        {/* ── IDENTIDAD (justo después del hero) ── */}
        <IdentityBlock />

        {/* ── LAYOUT: timeline + sidebar ── */}
        <div className="hist-layout">
          {/* timeline */}
          <div>
            <MLabel>Cronología del club</MLabel>
            <Timeline />
          </div>

        </div>
      </div>
    </>
  )
}
