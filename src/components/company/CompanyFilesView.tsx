import React, { useState, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  UploadCloud,
  Search,
  FileText,
  CheckCircle2,
  Clock,
  Trash2,
  Download,
  Eye,
  Receipt
} from 'lucide-react'
import { useCompany } from '../../context/CompanyContext'
import type { CompanyDocument } from '../../types/company'

interface CompanyFilesViewProps {
  theme?: 'light' | 'dark'
}

export const CompanyFilesView: React.FC<CompanyFilesViewProps> = ({ theme = 'light' }) => {
  const { activeEntity, activeEntityDocuments, uploadDocument, deleteDocument } = useCompany()
  const [searchQuery, setSearchQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState<string>('all')
  const [isDragOverSurface, setIsDragOverSurface] = useState(false)
  const [previewDoc, setPreviewDoc] = useState<CompanyDocument | null>(null)

  const fileInputRef = useRef<HTMLInputElement>(null)
  const isDark = theme === 'dark'

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'EUR',
      maximumFractionDigits: 0
    }).format(val)
  }

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' o'
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' Ko'
    return (bytes / (1024 * 1024)).toFixed(1) + ' Mo'
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOverSurface(true)
  }

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOverSurface(false)
  }

  const processFiles = async (fileList: FileList | File[]) => {
    const filesArray = Array.from(fileList)
    for (const file of filesArray) {
      await uploadDocument(file)
    }
  }

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOverSurface(false)
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      await processFiles(e.dataTransfer.files)
    }
  }

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      await processFiles(e.target.files)
      e.target.value = ''
    }
  }

  const filteredDocs = activeEntityDocuments.filter((doc) => {
    const matchesSearch = doc.name.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesCat = categoryFilter === 'all' || doc.category === categoryFilter
    return matchesSearch && matchesCat
  })

  const getCategoryBadge = (cat: CompanyDocument['category']) => {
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

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`relative flex-1 rounded-3xl p-6 transition-all duration-300 backdrop-blur-md flex flex-col border ${
        isDragOverSurface
          ? isDark
            ? 'bg-slate-900/95 border-2 border-dashed border-indigo-400 ring-4 ring-indigo-500/20'
            : 'bg-indigo-50/70 border-2 border-dashed border-indigo-400 ring-4 ring-indigo-300/30'
          : isDark
          ? 'bg-slate-900/85 border-slate-700/60 shadow-[0_8px_32px_rgba(0,0,0,0.5)]'
          : 'bg-white/95 border-slate-100 shadow-[0_4px_24px_rgba(0,0,0,0.04)]'
      }`}
    >
      <input
        id="company-file-input"
        ref={fileInputRef}
        type="file"
        multiple
        className="hidden"
        onChange={handleFileSelect}
      />

      {/* Surface Drag Overlay Message */}
      <AnimatePresence>
        {isDragOverSurface && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-indigo-600/10 backdrop-blur-xs rounded-3xl pointer-events-none"
          >
            <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 shadow-2xl flex flex-col items-center gap-3 text-center border border-indigo-200 dark:border-indigo-800">
              <UploadCloud size={44} className="text-indigo-600 dark:text-indigo-400 animate-bounce" />
              <p className="text-sm font-bold text-slate-800 dark:text-white">
                Déposez vos factures ou devis ici pour les classer dans {activeEntity.name}
              </p>
              <p className="text-xs text-slate-400">Rapprochement automatique avec le compte Revolut Business</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top Filter & Search Controls */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-3 flex-1 max-w-lg">
          {/* Search bar */}
          <div className="relative flex-1">
            <Search size={15} className="absolute left-3.5 top-3 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Rechercher dans les documents de ${activeEntity.name}...`}
              className={`w-full pl-9 pr-4 py-2 rounded-2xl text-xs border focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'
              }`}
            />
          </div>

          {/* Category filter pills */}
          <div
            className={`hidden md:inline-flex items-center p-0.5 rounded-2xl border text-xs ${
              isDark ? 'bg-slate-800 border-slate-700' : 'bg-slate-100 border-slate-200'
            }`}
          >
            {['all', 'Facture client', 'Facture fournisseur', 'Devis'].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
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

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center justify-center gap-2 px-5 py-2 rounded-full bg-[#111827] text-white text-xs font-semibold hover:bg-black transition-all shadow-md cursor-pointer"
        >
          <UploadCloud size={14} />
          <span>Importer facture / devis</span>
        </button>
      </div>

      {/* Documents Grid / Table */}
      <div className="flex-1 overflow-y-auto max-h-[calc(100vh-360px)] pr-1 custom-scrollbar">
        {filteredDocs.length > 0 ? (
          <div className="space-y-2.5">
            {filteredDocs.map((doc) => (
              <motion.div
                key={doc.id}
                layout
                whileHover={{ scale: 1.004 }}
                className={`flex items-center justify-between p-4 rounded-2xl border transition-all duration-150 ${
                  isDark
                    ? 'bg-slate-800/60 border-slate-700/50 hover:bg-slate-800/90'
                    : 'bg-white border-slate-100 hover:border-slate-200 shadow-2xs'
                }`}
              >
                {/* Left: Icon & Title & Details */}
                <div className="flex items-center gap-4 min-w-0">
                  <div className="w-10 h-10 rounded-2xl bg-indigo-50 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400 flex items-center justify-center flex-shrink-0">
                    <Receipt size={20} />
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                        {doc.name}
                      </p>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${getCategoryBadge(doc.category)}`}>
                        {doc.category}
                      </span>
                    </div>

                    <div className="flex items-center gap-3 text-[11px] text-slate-400 mt-1">
                      <span>Taille : {formatFileSize(doc.size)}</span>
                      <span>•</span>
                      <span>Date : {doc.date}</span>
                    </div>
                  </div>
                </div>

                {/* Right: Montant TTC + Revolut Matching Badge + Actions */}
                <div className="flex items-center gap-5">
                  <div className="text-right">
                    <p className="text-sm font-bold font-mono text-[#111827] dark:text-white">
                      {formatCurrency(doc.amountTTC)}
                    </p>

                    {/* Revolut Link Badge */}
                    {doc.revolutMatched ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 mt-0.5">
                        <CheckCircle2 size={11} />
                        Payé via Revolut Pro
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[10px] text-slate-400 mt-0.5">
                        <Clock size={11} />
                        En attente paiement
                      </span>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setPreviewDoc(doc)}
                      title="Aperçu"
                      className="p-2 rounded-xl text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                    >
                      <Eye size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={() => alert(`Téléchargement de : ${doc.name}`)}
                      title="Télécharger"
                      className="p-2 rounded-xl text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                    >
                      <Download size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteDocument(doc.id)}
                      title="Supprimer"
                      className="p-2 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="h-64 flex flex-col items-center justify-center text-center p-6 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-3xl">
            <FileText size={40} className="text-slate-300 dark:text-slate-600 mb-2" />
            <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
              Aucun document pour {activeEntity.name}
            </p>
            <p className="text-xs text-slate-400 mt-1 max-w-sm">
              Glissez et déposez des factures ou devis ici pour déclencher le rapprochement Revolut.
            </p>
          </div>
        )}
      </div>

      {/* Preview Modal */}
      {previewDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div
            className={`w-full max-w-md rounded-[36px] p-6 shadow-2xl border ${
              isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-200 text-slate-800'
            }`}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-bold truncate pr-4">{previewDoc.name}</h3>
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                ✕
              </button>
            </div>
            <div className="py-6 text-center space-y-2">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                <Receipt size={24} />
              </div>
              <p className="text-sm font-bold">{previewDoc.name}</p>
              <p className="text-lg font-extrabold text-indigo-600 dark:text-indigo-400">
                {formatCurrency(previewDoc.amountTTC)}
              </p>
              <p className="text-xs text-slate-400">
                Catégorie : {previewDoc.category} • Date : {previewDoc.date}
              </p>
              <div className="mt-4 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800 text-xs text-slate-500">
                {previewDoc.revolutMatched
                  ? 'Rapprochement validé avec le compte Revolut Business.'
                  : 'En attente de transaction correspondante sur le compte pro.'}
              </div>
            </div>
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                className="px-4 py-2 text-xs text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer"
              >
                Fermer
              </button>
              <button
                type="button"
                onClick={() => {
                  alert(`Téléchargement de : ${previewDoc.name}`)
                  setPreviewDoc(null)
                }}
                className="px-5 py-2 bg-[#111827] text-white text-xs font-semibold rounded-full hover:bg-black cursor-pointer shadow-md"
              >
                Télécharger
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
