import { useState } from 'react'
import { Download, Receipt } from 'lucide-react'
import type { CompanyDocument } from '../../../types/company'
import { formatFileSize, type DisplayDocument } from './fileHelpers'

interface DocumentPreviewModalProps {
  doc: DisplayDocument
  pdfUrl: string | null
  isDark: boolean
  onClose: () => void
  onDownload: (doc: DisplayDocument) => void
  onSaveMeta: (
    doc: DisplayDocument,
    meta: {
      category: CompanyDocument['category']
      amountTTC: number
      revolutMatched: boolean
    }
  ) => Promise<void>
}

export function DocumentPreviewModal({
  doc,
  pdfUrl,
  isDark,
  onClose,
  onDownload,
  onSaveMeta,
}: DocumentPreviewModalProps) {
  const [editCategory, setEditCategory] = useState<CompanyDocument['category']>(
    doc.category
  )
  const [editAmount, setEditAmount] = useState<string>(
    String(doc.amountTTC ?? 0)
  )
  const [editMatched, setEditMatched] = useState<boolean>(doc.revolutMatched)

  const handleSave = async () => {
    const amountNum = Math.max(0, Number(editAmount) || 0)
    await onSaveMeta(doc, {
      category: editCategory,
      amountTTC: amountNum,
      revolutMatched: editMatched,
    })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
      <div
        className={`w-full ${
          pdfUrl ? 'max-w-3xl' : 'max-w-md'
        } max-h-[90vh] flex flex-col rounded-[36px] p-6 shadow-2xl border overflow-hidden ${
          isDark
            ? 'bg-slate-900 border-slate-700 text-white'
            : 'bg-white border-slate-200 text-slate-800'
        }`}
      >
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <h3 className="text-sm font-bold truncate pr-4">{doc.name}</h3>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
          >
            ✕
          </button>
        </div>

        <div className="py-4 space-y-4 overflow-y-auto custom-scrollbar">
          {pdfUrl ? (
            <iframe
              src={pdfUrl}
              title={`Aperçu ${doc.name}`}
              className="w-full h-[46vh] rounded-2xl border border-slate-200 dark:border-slate-700 bg-white"
            />
          ) : (
            <div className="text-center space-y-1">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                <Receipt size={24} />
              </div>
              <p className="text-xs text-slate-400">
                {formatFileSize(doc.size)} • {doc.date}
              </p>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                Catégorie
              </label>
              <select
                value={editCategory}
                onChange={(e) =>
                  setEditCategory(
                    e.target.value as CompanyDocument['category']
                  )
                }
                className={`w-full px-3 py-2 rounded-xl border text-xs ${
                  isDark
                    ? 'bg-slate-800 border-slate-700 text-white'
                    : 'bg-slate-50 border-slate-200 text-slate-900'
                }`}
              >
                <option value="Facture client">Facture client</option>
                <option value="Facture fournisseur">Facture fournisseur</option>
                <option value="Devis">Devis</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                Montant TTC (€)
              </label>
              <input
                type="number"
                min={0}
                step="0.01"
                value={editAmount}
                onChange={(e) => setEditAmount(e.target.value)}
                className={`w-full px-3 py-2 rounded-xl border text-xs font-mono ${
                  isDark
                    ? 'bg-slate-800 border-slate-700 text-white'
                    : 'bg-slate-50 border-slate-200 text-slate-900'
                }`}
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs font-medium cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={editMatched}
              onChange={(e) => setEditMatched(e.target.checked)}
              className="rounded accent-emerald-600"
            />
            <span>Marquer comme rapproché / payé via Revolut Pro</span>
          </label>
        </div>

        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onDownload(doc)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Download size={13} />
            <span>Télécharger</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 text-xs text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="button"
              onClick={() => void handleSave()}
              className="px-5 py-2 bg-[#111827] text-white text-xs font-semibold rounded-full hover:bg-black cursor-pointer shadow-md"
            >
              Enregistrer
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
