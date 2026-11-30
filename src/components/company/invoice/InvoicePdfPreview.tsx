import { Download } from 'lucide-react'

interface InvoicePdfPreviewProps {
  invoiceNumber: string
  previewUrl: string
  isDark: boolean
  onDownload: () => void
  onBack: () => void
}

export function InvoicePdfPreview({
  invoiceNumber,
  previewUrl,
  isDark,
  onDownload,
  onBack,
}: InvoicePdfPreviewProps) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold text-indigo-500">
          Aperçu PDF de la facture {invoiceNumber}
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onDownload}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
              isDark
                ? 'border-slate-700 hover:bg-slate-800'
                : 'border-slate-200 hover:bg-slate-100'
            }`}
          >
            <Download size={13} />
            Télécharger
          </button>
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-200 dark:bg-slate-800 hover:opacity-90 cursor-pointer"
          >
            Retour au formulaire
          </button>
        </div>
      </div>
      <iframe
        src={previewUrl}
        title="Aperçu PDF de la facture"
        className="w-full h-[54vh] rounded-2xl border border-slate-200 dark:border-slate-700 bg-white"
      />
    </div>
  )
}
