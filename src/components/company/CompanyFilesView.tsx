import React from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { FileText, Loader2, UploadCloud } from 'lucide-react'
import { CreateInvoiceModal } from './modal/CreateInvoiceModal'
import { FilesToolbar } from './files/FilesToolbar'
import { FileDocumentRow } from './files/FileDocumentRow'
import { DocumentPreviewModal } from './files/DocumentPreviewModal'
import { useCompanyFiles } from './files/useCompanyFiles'

interface CompanyFilesViewProps {
  theme?: 'light' | 'dark'
}

export const CompanyFilesView: React.FC<CompanyFilesViewProps> = ({
  theme = 'light',
}) => {
  const {
    activeEntity,
    isLoadingFiles,
    refreshFiles,
    fileInputRef,
    searchQuery,
    setSearchQuery,
    categoryFilter,
    setCategoryFilter,
    isDragOverSurface,
    setIsDragOverSurface,
    uploadingBatch,
    previewDoc,
    previewPdfUrl,
    isCreateInvoiceOpen,
    setIsCreateInvoiceOpen,
    localDocs,
    syncingDocName,
    mergedDocs,
    existingDocNames,
    filteredDocs,
    openPreview,
    closePreview,
    handleSaveMeta,
    processFiles,
    handleSyncClientsToNextcloud,
    handleSaveInvoice,
    handleSyncLocalToNextcloud,
    handleDownloadDoc,
    handleDeleteDoc,
  } = useCompanyFiles()

  const isDark = theme === 'dark'

  if (!activeEntity) return null

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault()
        setIsDragOverSurface(true)
      }}
      onDragLeave={(e) => {
        e.preventDefault()
        setIsDragOverSurface(false)
      }}
      onDrop={(e) => {
        e.preventDefault()
        setIsDragOverSurface(false)
        if (e.dataTransfer.files?.length) void processFiles(e.dataTransfer.files)
      }}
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
      <CreateInvoiceModal
        isOpen={isCreateInvoiceOpen}
        theme={theme}
        entity={activeEntity}
        existingDocNames={existingDocNames}
        onClose={() => setIsCreateInvoiceOpen(false)}
        onSaveInvoice={handleSaveInvoice}
        onSyncClientsToNextcloud={handleSyncClientsToNextcloud}
      />
      <input
        id="company-file-input"
        ref={fileInputRef}
        type="file"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.length) {
            void processFiles(e.target.files)
            e.target.value = ''
          }
        }}
      />

      {/* Surface Drag Overlay */}
      <AnimatePresence>
        {isDragOverSurface && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-indigo-600/10 backdrop-blur-xs rounded-3xl pointer-events-none"
          >
            <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 shadow-2xl flex flex-col items-center gap-3 text-center border border-indigo-200 dark:border-indigo-800">
              <UploadCloud
                size={44}
                className="text-indigo-600 dark:text-indigo-400 animate-bounce"
              />
              <p className="text-sm font-bold text-slate-800 dark:text-white">
                Déposez vos factures, statuts ou devis pour {activeEntity.name}
              </p>
              <p className="text-xs text-slate-400">
                Sauvegarde directe sur Nextcloud WebDAV (
                {activeEntity.folderPath || '/NEXUS-ERP/Companies'})
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <FilesToolbar
        entity={activeEntity}
        isDark={isDark}
        isLoadingFiles={isLoadingFiles}
        pendingLocalCount={localDocs.length}
        searchQuery={searchQuery}
        categoryFilter={categoryFilter}
        onSearchChange={setSearchQuery}
        onCategoryChange={setCategoryFilter}
        onRefresh={() => void refreshFiles()}
        onImportClick={() => fileInputRef.current?.click()}
        onCreateInvoiceClick={() => setIsCreateInvoiceOpen(true)}
      />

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

      {/* Documents List */}
      <div className="flex-1 overflow-y-auto max-h-[calc(100vh-380px)] pr-1 custom-scrollbar">
        {isLoadingFiles && mergedDocs.length === 0 ? (
          <div className="h-64 flex flex-col items-center justify-center text-center p-6">
            <Loader2 size={28} className="animate-spin text-indigo-500 mb-2" />
            <p className="text-xs font-medium text-slate-400">
              Chargement des documents Nextcloud de {activeEntity.name}...
            </p>
          </div>
        ) : filteredDocs.length > 0 ? (
          <div className="space-y-2.5">
            {filteredDocs.map((doc) => (
              <FileDocumentRow
                key={doc.id}
                doc={doc}
                isDark={isDark}
                isSyncing={syncingDocName === doc.name}
                onSync={(d) => void handleSyncLocalToNextcloud(d)}
                onPreview={openPreview}
                onDownload={(d) => void handleDownloadDoc(d)}
                onDelete={(d) => void handleDeleteDoc(d)}
              />
            ))}
          </div>
        ) : (
          <div className="h-64 flex flex-col items-center justify-center text-center p-6 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-3xl">
            <FileText
              size={40}
              className="text-slate-300 dark:text-slate-600 mb-2"
            />
            <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
              Aucun document pour {activeEntity.name}
            </p>
            <p className="text-xs text-slate-400 mt-1 max-w-sm">
              Importez un fichier existant ou créez une nouvelle facture PDF
              pour {activeEntity.name}.
            </p>
          </div>
        )}
      </div>

      {previewDoc && (
        <DocumentPreviewModal
          key={previewDoc.id}
          doc={previewDoc}
          pdfUrl={previewPdfUrl}
          isDark={isDark}
          onClose={closePreview}
          onDownload={(d) => void handleDownloadDoc(d)}
          onSaveMeta={handleSaveMeta}
        />
      )}
    </div>
  )
}
