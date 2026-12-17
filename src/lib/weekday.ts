const WEEKDAYS_ES = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']

/** Spanish weekday of a calendar day ("YYYY-MM-DD"), whatever the server's timezone. */
export function weekdayOf(date: string): string {
  return WEEKDAYS_ES[new Date(`${date}T12:00:00Z`).getUTCDay()] ?? ''
}
