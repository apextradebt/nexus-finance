export function addDaysToIso(iso: string, days: number): string {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number)
  if (!y || !m || !d) return iso
  const dt = new Date(Date.UTC(y, m - 1, d + days))
  return dt.toISOString().slice(0, 10)
}

export function diffDaysInclusive(start?: string, end?: string): number | null {
  if (!start || !end) return null
  const [y1, m1, d1] = start.slice(0, 10).split('-').map(Number)
  const [y2, m2, d2] = end.slice(0, 10).split('-').map(Number)
  if (!y1 || !y2) return null
  const t1 = Date.UTC(y1, m1 - 1, d1)
  const t2 = Date.UTC(y2, m2 - 1, d2)
  return Math.round((t2 - t1) / 86_400_000) + 1
}

export function formatShortFr(iso?: string): string {
  if (!iso) return ''
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number)
  if (!y || !m || !d) return iso
  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: 'short',
  }).format(new Date(Date.UTC(y, m - 1, d, 12)))
}
