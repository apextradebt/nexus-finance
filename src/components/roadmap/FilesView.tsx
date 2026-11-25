import React, { useState, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  UploadCloud,
  Search,
  FileText,
  FileSpreadsheet,
  Image as ImageIcon,
  Archive,
  File as FileGeneric,
  Trash2,
  Download,
  Eye,
  Loader2,
} from 'lucide-react'
import { useRoadmap } from '../../context/RoadmapContext'
import type { ProjectFile } from '../../types/roadmap'

interface FilesViewProps {
  theme?: 'light' | 'dark'
}

export const FilesView: React.FC<FilesViewProps> = ({ theme = 'light' }) => {
  const {
    activeProjectFiles,
    isLoadingFiles,
    uploadFiles,
    downloadFile,
    deleteFile,
  } = useRoadmap()
  const [searchQuery, setSearchQuery] = useState('')
  const [isDragOverSurface, setIsDragOverSurface] = useState(false)
  const [uploadingBatch, setUploadingBatch] = useState<
    { id: string; label: string; progress: number }[]
  >([])
  const [previewFile, setPreviewFile] = useState<ProjectFile | null>(null)

  const fileInputRef = useRef<HTMLInputElement>(null)
  const isDark = theme === 'dark'

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' o'
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' Ko'
    return (bytes / (1024 * 1024)).toFixed(1) + ' Mo'
  }

  const getFileIcon = (type: ProjectFile['type']) => {
    switch (type) {
      case 'pdf':
        return (
          <div className="w-10 h-10 rounded-2xl bg-rose-100 text-rose-600 dark:bg-rose-950/80 dark:text-rose-400 flex items-center justify-center">
            <FileText size={20} />
          </div>
        )
      case 'spreadsheet':
        return (
          <div className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-600 dark:bg-emerald-950/80 dark:text-emerald-400 flex items-center justify-center">
            <FileSpreadsheet size={20} />
          </div>
        )
      case 'image':
        return (
          <div className="w-10 h-10 rounded-2xl bg-indigo-100 text-indigo-600 dark:bg-indigo-950/80 dark:text-indigo-400 flex items-center justify-center">
            <ImageIcon size={20} />
          </div>
        )
      case 'archive':
        return (
          <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-600 dark:bg-amber-950/80 dark:text-amber-400 flex items-center justify-center">
            <Archive size={20} />
          </div>
        )
      case 'document':
      default:
        return (
          <div className="w-10 h-10 rounded-2xl bg-sky-100 text-sky-600 dark:bg-sky-950/80 dark:text-sky-400 flex items-center justify-center">
            <FileGeneric size={20} />
          </div>
        )
    }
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
    if (filesArray.length === 0) return

    const batchId = `upload-${Date.now()}`
    const label =
      filesArray.length === 1
        ? filesArray[0].name
        : `${filesArray.length} fichiers (${filesArray[0].name}...)`

    setUploadingBatch((prev) => [...prev, { id: batchId, label, progress: 5 }])

    await uploadFiles(filesArray, (percent) => {
      setUploadingBatch((prev) =>
        prev.map((item) =>
          item.id === batchId ? { ...item, progress: percent } : item
        )
      )
    })

    setUploadingBatch((prev) => prev.filter((item) => item.id !== batchId))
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

  const filteredFiles = activeProjectFiles.filter((f) =>
    f.name.toLowerCase().includes(searchQuery.toLowerCase())
  )

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={(e) => void handleDrop(e)}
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
        ref={fileInputRef}
        type="file"
        multiple
        className="hidden"
        onChange={(e) => void handleFileSelect(e)}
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
            <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 shadow-2xl flex flex-col items-center gap-3 text-center border border-indigo-200 dark:border-indigo-800">
              <UploadCloud
                size={44}
                className="text-indigo-600 dark:text-indigo-400 animate-bounce"
              />
              <p className="text-sm font-bold text-slate-800 dark:text-white">
                Déposez vos fichiers ici pour les importer directement dans le projet
              </p>
              <p className="text-xs text-slate-400">
                PDF, Excel, Images, Spécifications techniques...
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top Controls: Search + Upload Button */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 mb-6">
        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <Search size={15} className="absolute left-3.5 top-3 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Rechercher un document ou fichier..."
            className={`w-full pl-9 pr-4 py-2 rounded-2xl text-xs border focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-colors ${
              isDark
                ? 'bg-slate-800 border-slate-700 text-white'
                : 'bg-slate-50 border-slate-200 text-slate-800'
            }`}
          />
        </div>

        {/* Upload Trigger Button */}
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center justify-center gap-2 px-5 py-2 rounded-full bg-[#111827] text-white text-xs font-semibold hover:bg-black transition-all shadow-md cursor-pointer"
        >
          <UploadCloud size={14} />
          <span>Importer des fichiers</span>
        </button>
      </div>

      {/* Uploading progress feedback */}
      {uploadingBatch.length > 0 && (
        <div className="mb-4 space-y-2">
          {uploadingBatch.map((up) => (
            <div
              key={up.id}
              className={`p-3 rounded-2xl border flex items-center justify-between text-xs ${
                isDark
                  ? 'bg-slate-800/80 border-slate-700'
                  : 'bg-indigo-50/80 border-indigo-100'
              }`}
            >
              <div className="flex items-center gap-2 truncate">
                <Loader2 size={14} className="animate-spin text-indigo-500" />
                <span className="font-medium text-slate-700 dark:text-slate-200 truncate">
                  {up.label}
                </span>
              </div>
              <span className="text-indigo-600 dark:text-indigo-400 font-semibold text-[11px]">
                {up.progress}%
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Files Table / List */}
      <div className="flex-1 overflow-y-auto max-h-[calc(100vh-360px)] pr-1 custom-scrollbar">
        {isLoadingFiles && activeProjectFiles.length === 0 ? (
          <div className="h-64 flex flex-col items-center justify-center text-center p-6">
            <Loader2 size={28} className="animate-spin text-indigo-500 mb-2" />
            <p className="text-xs font-medium text-slate-400">
              Chargement des fichiers Nextcloud WebDAV...
            </p>
          </div>
        ) : filteredFiles.length > 0 ? (
          <div className="space-y-2">
            {filteredFiles.map((file) => (
              <motion.div
                key={file.id}
                layout
                whileHover={{ scale: 1.005 }}
                className={`flex items-center justify-between p-3.5 rounded-2xl border transition-all duration-150 ${
                  isDark
                    ? 'bg-slate-800/60 border-slate-700/50 hover:bg-slate-800/90 hover:border-slate-600'
                    : 'bg-white border-slate-100 hover:border-slate-200 hover:shadow-sm'
                }`}
              >
                {/* File info */}
                <div className="flex items-center gap-3.5 min-w-0">
                  {getFileIcon(file.type)}
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
                      {file.name}
                    </p>
                    <div className="flex items-center gap-3 text-[11px] text-slate-400 mt-0.5">
                      <span>{formatFileSize(file.size)}</span>
                      <span>•</span>
                      <span>{file.uploadedAt}</span>
                    </div>
                  </div>
                </div>

                {/* Right side: Uploader & Actions */}
                <div className="flex items-center gap-4">
                  {/* Uploader avatar */}
                  <div className="hidden sm:flex items-center gap-2">
                    <img
                      src={file.uploadedBy.avatar}
                      alt={file.uploadedBy.name}
                      title={`Stockage : ${file.uploadedBy.name}`}
                      className="w-6 h-6 rounded-full object-cover ring-1 ring-slate-200 dark:ring-slate-700"
                    />
                    <span className="text-[11px] text-slate-400 hidden md:inline">
                      {file.uploadedBy.name.split(' ')[0]}
                    </span>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setPreviewFile(file)}
                      title="Aperçu rapide"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                    >
                      <Eye size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={() => void downloadFile(file.name)}
                      title="Télécharger"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                    >
                      <Download size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteFile(file.name)}
                      title="Supprimer"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        ) : (
          /* Empty state */
          <div className="h-64 flex flex-col items-center justify-center text-center p-6 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
            <UploadCloud
              size={40}
              className="text-slate-300 dark:text-slate-600 mb-2"
            />
            <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
              Aucun fichier dans ce projet
            </p>
            <p className="text-xs text-slate-400 mt-1 max-w-sm">
              Glissez et déposez des documents ici ou cliquez sur "Importer des fichiers".
            </p>
          </div>
        )}
      </div>

      {/* File Preview Modal */}
      {previewFile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div
            className={`w-full max-w-lg rounded-3xl p-6 shadow-2xl border ${
              isDark
                ? 'bg-slate-900 border-slate-700 text-white'
                : 'bg-white border-slate-200 text-slate-800'
            }`}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-bold truncate pr-4">{previewFile.name}</h3>
              <button
                type="button"
                onClick={() => setPreviewFile(null)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>
            <div className="py-8 flex flex-col items-center justify-center text-center">
              {getFileIcon(previewFile.type)}
              <p className="text-sm font-semibold mt-3">{previewFile.name}</p>
              <p className="text-xs text-slate-400 mt-1">
                Taille : {formatFileSize(previewFile.size)} • Extension : .
                {(previewFile.extension || 'bin').toUpperCase()}
              </p>
              <div className="mt-4 p-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs text-slate-500 max-w-sm">
                Aperçu sécurisé via le stockage cloud du projet. Intégration WebDAV Nextcloud active.
              </div>
            </div>
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPreviewFile(null)}
                className="px-4 py-2 text-xs text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer"
              >
                Fermer
              </button>
              <button
                type="button"
                onClick={() => {
                  void downloadFile(previewFile.name)
                  setPreviewFile(null)
                }}
                className="px-5 py-2 bg-[#111827] text-white text-xs font-semibold rounded-full hover:bg-black cursor-pointer"
              >
                Télécharger le fichier
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
