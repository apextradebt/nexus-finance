import { motion } from 'framer-motion'
import {
  CheckCircle2,
  Clock,
  CloudOff,
  Download,
  Eye,
  Loader2,
  Receipt,
  Send,
  Trash2,
} from 'lucide-react'
import {
  formatCurrency,
  formatFileSize,
  getCategoryBadge,
  type DisplayDocument,
} from './fileHelpers'

interface FileDocumentRowProps {
  doc: DisplayDocument
  isDark: boolean
  isSyncing: boolean
  onSync: (doc: DisplayDocument) => void
  onPreview: (doc: DisplayDocument) => void
  onDownload: (doc: DisplayDocument) => void
  onDelete: (doc: DisplayDocument) => void
}

export function FileDocumentRow({
  doc,
  isDark,
  isSyncing,
  onSync,
  onPreview,
  onDownload,
  onDelete,
}: FileDocumentRowProps) {
  const isLocal = doc.storageStatus === 'local'

  return (
    <motion.div
      layout
      whileHover={{ scale: 1.004 }}
      className={`flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 p-4 rounded-2xl border transition-all duration-150 ${
        isLocal
          ? isDark
            ? 'bg-amber-950/20 border-amber-800/50 hover:bg-amber-950/35'
            : 'bg-amber-50/50 border-amber-200/80 hover:border-amber-300'
          : isDark
            ? 'bg-slate-800/60 border-slate-700/50 hover:bg-slate-800/90'
            : 'bg-white border-slate-100 hover:border-slate-200 shadow-2xs'
      }`}
    >
      {/* Left: Icon & Title & Details */}
      <div className="flex items-center gap-4 min-w-0">
        <div
          className={`w-10 h-10 rounded-2xl flex items-center justify-center flex-shrink-0 ${
            isLocal
              ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
              : 'bg-indigo-50 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400'
          }`}
        >
          <Receipt size={20} />
        </div>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
              {doc.name}
            </p>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border shrink-0 ${getCategoryBadge(
                doc.category,
                isDark
              )}`}
            >
              {doc.category}
            </span>
            {isLocal && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 shrink-0">
                <CloudOff size={10} />
                Local (hors-ligne)
              </span>
            )}
          </div>

          <div className="flex items-center gap-3 text-[11px] text-slate-400 mt-1">
            <span>Taille : {formatFileSize(doc.size)}</span>
            <span>•</span>
            <span>Date : {doc.date}</span>
            {doc.clientName && (
              <>
                <span>•</span>
                <span className="truncate">Client : {doc.clientName}</span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Right: Montant TTC + Status Badge + Actions */}
      <div className="flex items-center gap-4 ml-auto">
        <div className="text-right">
          <p className="text-sm font-bold font-mono text-[#111827] dark:text-white">
            {doc.amountTTC > 0 ? formatCurrency(doc.amountTTC) : '—'}
          </p>

          {isLocal ? (
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-600 dark:text-amber-400 mt-0.5">
              <CloudOff size={11} />
              En attente Nextcloud
            </span>
          ) : doc.revolutMatched ? (
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 mt-0.5">
              <CheckCircle2 size={11} />
              Payé via Revolut Pro
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-[10px] text-slate-400 mt-0.5">
              <Clock size={11} />
              Stocké Nextcloud
            </span>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1">
          {isLocal && (
            <button
              type="button"
              onClick={() => onSync(doc)}
              disabled={isSyncing}
              title="Envoyer sur Nextcloud"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-[11px] font-semibold hover:bg-indigo-700 disabled:opacity-60 transition cursor-pointer mr-1"
            >
              {isSyncing ? (
                <Loader2 size={12} className="animate-spin" />
              ) : (
                <Send size={12} />
              )}
              <span>Envoyer sur Nextcloud</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onPreview(doc)}
            title="Aperçu et métadonnées comptables"
            className="p-2 rounded-xl text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
          >
            <Eye size={15} />
          </button>
          <button
            type="button"
            onClick={() => onDownload(doc)}
            title={
              isLocal
                ? 'Télécharger le PDF local'
                : 'Télécharger depuis Nextcloud'
            }
            className="p-2 rounded-xl text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
          >
            <Download size={15} />
          </button>
          <button
            type="button"
            onClick={() => onDelete(doc)}
            title={
              isLocal ? 'Supprimer le fichier local' : 'Supprimer de Nextcloud'
            }
            className="p-2 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
          >
            <Trash2 size={15} />
          </button>
        </div>
      </div>
    </motion.div>
  )
}
