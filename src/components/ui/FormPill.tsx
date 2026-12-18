const FORM_MAP: Record<string, { label: string; tone: string }> = {
  W: {
    label: 'V',
    tone: 'bg-[var(--win)] text-[var(--black)] border-[1.5px] border-solid border-[var(--black)]',
  },
  D: { label: 'E', tone: 'bg-[var(--draw)] text-[var(--white)]' },
  L: { label: 'D', tone: 'bg-[var(--loss)] text-[var(--white)]' },
}

export function FormPill({ result }: { result: string }) {
  const f = FORM_MAP[result]
  return (
    <div
      className={`flex size-[22px] items-center justify-center rounded-[4px] font-display text-[10px] font-black ${f?.tone ?? 'bg-[var(--muted)] text-[var(--white)]'}`}
    >
      {f?.label ?? result}
    </div>
  )
}
