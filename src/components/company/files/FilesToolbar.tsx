import {
  FilePlus2,
  FolderOpen,
  RefreshCw,
  Search,
  UploadCloud,
} from 'lucide-react'
import type { CompanyEntity } from '../../../types/company'

interface FilesToolbarProps {
  entity: CompanyEntity
  isDark: boolean
  isLoadingFiles: boolean
  pendingLocalCount: number
  searchQuery: string
  categoryFilter: string
  onSearchChange: (value: string) => void
  onCategoryChange: (cat: string) => void
  onRefresh: () => void
  onImportClick: () => void
  onCreateInvoiceClick: () => void
}

const CATEGORIES = ['all', 'Facture client', 'Facture fournisseur', 'Devis']

export function FilesToolbar({
  entity,
  isDark,
  isLoadingFiles,
  pendingLocalCount,
  searchQuery,
  categoryFilter,
  onSearchChange,
  onCategoryChange,
  onRefresh,
  onImportClick,
  onCreateInvoiceClick,
}: FilesToolbarProps) {
  return (
    <>
      {/* Nextcloud Folder Context Strip */}
      <div className="flex items-center justify-between gap-2 mb-4 pb-3 border-b border-slate-100 dark:border-slate-800/80 text-xs">
        <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 min-w-0">
          <FolderOpen size={14} className="text-indigo-500 flex-shrink-0" />
          <span className="truncate font-mono text-[11px]">
            Nextcloud :{' '}
            {entity.folderPath || `/NEXUS-ERP/Companies/${entity.id}`}
          </span>
          {pendingLocalCount > 0 && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/15 text-amber-600 dark:text-amber-400 shrink-0">
              {pendingLocalCount} en attente de synchro
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onRefresh}
          title="Actualiser depuis Nextcloud"
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] font-medium text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <RefreshCw
            size={12}
            className={isLoadingFiles ? 'animate-spin text-indigo-500' : ''}
          />
          <span>Actualiser</span>
        </button>
      </div>

      {/* Top Filter & Search Controls */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 mb-5">
        <div className="flex items-center gap-3 flex-1 max-w-2xl">
          <div className="relative flex-1">
            <Search
              size={15}
              className="absolute left-3.5 top-3 text-slate-400"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={`Rechercher dans les documents de ${entity.name}...`}
              className={`w-full pl-9 pr-4 py-2 rounded-2xl text-xs border focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                isDark
                  ? 'bg-slate-800 border-slate-700 text-white'
                  : 'bg-slate-50 border-slate-200 text-slate-800'
              }`}
            />
          </div>

          <div
            className={`hidden md:inline-flex items-center p-0.5 rounded-2xl border text-xs ${
              isDark
                ? 'bg-slate-800 border-slate-700'
                : 'bg-slate-100 border-slate-200'
            }`}
          >
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => onCategoryChange(cat)}
                className={`px-3 py-1.5 rounded-xl transition-colors cursor-pointer ${
                  categoryFilter === cat
                    ? 'bg-white dark:bg-slate-900 text-[#111827] dark:text-white font-semibold shadow-xs'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-white'
                }`}
              >
                {cat === 'all' ? 'Tous' : cat}
              </button>
            ))}
          </div>
        </div>

        {/* Action buttons: Importer + Créer une facture */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onImportClick}
            className={`inline-flex items-center justify-center gap-2 px-4 py-2 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
              isDark
                ? 'bg-slate-800 border-slate-700 text-slate-100 hover:bg-slate-700'
                : 'bg-white border-slate-200 text-slate-800 hover:bg-slate-100 shadow-xs'
            }`}
          >
            <UploadCloud size={14} />
            <span>Importer</span>
          </button>

          <button
            type="button"
            onClick={onCreateInvoiceClick}
            className="inline-flex items-center justify-center gap-2 px-5 py-2 rounded-full bg-[#111827] text-white text-xs font-semibold hover:bg-black transition-all shadow-md cursor-pointer"
          >
            <FilePlus2 size={14} />
            <span>Créer une facture</span>
          </button>
        </div>
      </div>
    </>
  )
}
