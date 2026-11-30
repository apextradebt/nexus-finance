import type { CompanyDocument } from '../../../types/company'

export type DisplayDocument = CompanyDocument & {
  storageStatus: 'nextcloud' | 'local'
  pdfBase64?: string
  clientName?: string
}

export function formatCurrency(val: number): string {
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 2,
  }).format(val)
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return bytes + ' o'
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' Ko'
  return (bytes / (1024 * 1024)).toFixed(1) + ' Mo'
}

export function getCategoryBadge(
  cat: CompanyDocument['category'],
  isDark: boolean
): string {
  switch (cat) {
    case 'Facture client':
      return isDark
        ? 'bg-emerald-950/70 text-emerald-300 border-emerald-800/60'
        : 'bg-[#D1FAE5] text-[#065F46] border-[#A7F3D0]'
    case 'Facture fournisseur':
      return isDark
        ? 'bg-indigo-950/70 text-indigo-300 border-indigo-800/60'
        : 'bg-[#E0E7FF] text-[#3730A3] border-[#C7D2FE]'
    case 'Devis':
      return isDark
        ? 'bg-amber-950/70 text-amber-300 border-amber-800/60'
        : 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]'
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200'
  }
}
