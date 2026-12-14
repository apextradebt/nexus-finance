export function formatEuros(value: number): string {
  const rounded = Math.round(Number.isFinite(value) ? value : 0)
  return `${rounded.toLocaleString('fr-FR')} €`
}

export function formatPercent(ratio: number, decimals = 1): string {
  const safe = Number.isFinite(ratio) ? ratio : 0
  return `${(safe * 100).toFixed(decimals).replace('.', ',')} %`
}
