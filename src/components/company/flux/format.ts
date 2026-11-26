export const euros = (v: number) =>
  new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(
    Math.round(v)
  )

export const pourcent = (v: number, decimales = 1) =>
  `${(v * 100).toLocaleString('fr-FR', { maximumFractionDigits: decimales })} %`
