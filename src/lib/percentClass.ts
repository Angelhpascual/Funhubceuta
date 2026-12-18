// Tailwind only builds the classes it finds written in the code, so these
// percentage classes are declared up front in globals.css with
// @source inline("w-[{0..100}%]") and @source inline("h-[{0..100}%]").
// Values are rounded to whole percent: below what the eye can tell apart.

function toPercent(value: number): number {
  if (!Number.isFinite(value)) return 0
  return Math.min(100, Math.max(0, Math.round(value)))
}

export function widthPercent(value: number): string {
  return `w-[${toPercent(value)}%]`
}

export function heightPercent(value: number): string {
  return `h-[${toPercent(value)}%]`
}
