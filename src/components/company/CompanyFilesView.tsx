import React, { useEffect, useMemo, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { FileText, Loader2, UploadCloud } from 'lucide-react'
import { useCompany } from '../../context/CompanyContext'
import { companyApi } from '../../services/companyApi'
import {
  companyLocalStore,
  HIDDEN_CLIENTS_FILENAME,
} from '../../services/companyLocalStore'
import {
  base64ToPdfBlob,
  base64ToPdfFile,
  blobToBase64,
  buildInvoiceFilename,
  calculateInvoiceTotals,
  downloadBase64Pdf,
  generateInvoicePdfBlob,
} from '../../services/invoicePdf'
import type { CompanyDocument } from '../../types/company'
import type {
  InvoiceClient,
  InvoiceDraft,
  LocalPendingDocument,
} from '../../types/invoice'
import { CreateInvoiceModal } from './modal/CreateInvoiceModal'
import { FilesToolbar } from './files/FilesToolbar'
import { FileDocumentRow } from './files/FileDocumentRow'
import { DocumentPreviewModal } from './files/DocumentPreviewModal'
import type { DisplayDocument } from './files/fileHelpers'

interface CompanyFilesViewProps {
  theme?: 'light' | 'dark'
}

export const CompanyFilesView: React.FC<CompanyFilesViewProps> = ({
  theme = 'light',
}) => {
  const {
    activeEntity,
    activeEntityDocuments,
    isLoadingFiles,
    uploadFiles,
    downloadDocument,
    deleteDocument,
    updateDocumentMeta,
    refreshFiles,
    pushToast,
  } = useCompany()

  const [searchQuery, setSearchQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState<string>('all')
  const [isDragOverSurface, setIsDragOverSurface] = useState(false)
  const [uploadingBatch, setUploadingBatch] = useState<
    { id: string; label: string; progress: number }[]
  >([])
  const [previewDoc, setPreviewDoc] = useState<DisplayDocument | null>(null)
  const [previewPdfUrl, setPreviewPdfUrl] = useState<string | null>(null)
  const [isCreateInvoiceOpen, setIsCreateInvoiceOpen] = useState(false)
  const [localDocs, setLocalDocs] = useState<LocalPendingDocument[]>(() =>
    activeEntity ? companyLocalStore.getLocalDocs(activeEntity.id) : []
  )
  const [syncingDocName, setSyncingDocName] = useState<string | null>(null)

  const fileInputRef = useRef<HTMLInputElement>(null)
  const isDark = theme === 'dark'

  useEffect(() => {
    if (!activeEntity) {
      setLocalDocs([])
      return
    }
    setLocalDocs(companyLocalStore.getLocalDocs(activeEntity.id))
  }, [activeEntity])

  useEffect(() => {
    return () => {
      if (previewPdfUrl) URL.revokeObjectURL(previewPdfUrl)
    }
  }, [previewPdfUrl])

  const mergedDocs = useMemo<DisplayDocument[]>(() => {
    const remoteDocs: DisplayDocument[] = activeEntityDocuments
      .filter((d) => d.name !== HIDDEN_CLIENTS_FILENAME)
      .map((d) => ({ ...d, storageStatus: 'nextcloud' }))

    const remoteNames = new Set(remoteDocs.map((d) => d.name))
    const pendingLocals: DisplayDocument[] = localDocs
      .filter((d) => !remoteNames.has(d.name))
      .map((d) => ({ ...d, storageStatus: 'local' }))

    return [...pendingLocals, ...remoteDocs]
  }, [activeEntityDocuments, localDocs])

  const existingDocNames = useMemo(
    () => mergedDocs.map((d) => d.name),
    [mergedDocs]
  )

  const filteredDocs = mergedDocs.filter((doc) => {
    const matchesSearch =
      doc.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (doc.clientName ?? '').toLowerCase().includes(searchQuery.toLowerCase())
    const matchesCat =
      categoryFilter === 'all' || doc.category === categoryFilter
    return matchesSearch && matchesCat
  })

  const openPreview = (doc: DisplayDocument) => {
    if (previewPdfUrl) {
      URL.revokeObjectURL(previewPdfUrl)
      setPreviewPdfUrl(null)
    }
    if (doc.pdfBase64) {
      setPreviewPdfUrl(URL.createObjectURL(base64ToPdfBlob(doc.pdfBase64)))
    }
    setPreviewDoc(doc)
  }

  const closePreview = () => {
    if (previewPdfUrl) {
      URL.revokeObjectURL(previewPdfUrl)
      setPreviewPdfUrl(null)
    }
    setPreviewDoc(null)
  }

  const handleSaveMeta = async (
    doc: DisplayDocument,
    meta: {
      category: CompanyDocument['category']
      amountTTC: number
      revolutMatched: boolean
    }
  ) => {
    if (!activeEntity) return
    if (doc.storageStatus === 'local') {
      const updated = localDocs.map((d) =>
        d.name === doc.name ? { ...d, ...meta } : d
      )
      companyLocalStore.saveLocalDocs(activeEntity.id, updated)
      setLocalDocs(updated)
      pushToast('success', 'Métadonnées locales mises à jour')
      closePreview()
      return
    }
    await updateDocumentMeta(doc.name, meta)
    closePreview()
  }

  const processFiles = async (fileList: FileList | File[]) => {
    const filesArray = Array.from(fileList)
    if (filesArray.length === 0) return

    const batchId = `company-upload-${Date.now()}`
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

  const handleSyncClientsToNextcloud = async (
    entityId: string,
    clients: InvoiceClient[]
  ): Promise<boolean> => {
    try {
      const jsonBlob = new Blob([JSON.stringify(clients, null, 2)], {
        type: 'application/json',
      })
      const file = new File([jsonBlob], HIDDEN_CLIENTS_FILENAME, {
        type: 'application/json',
      })
      await companyApi.uploadCompanyFiles(entityId, [file])
      return true
    } catch {
      return false
    }
  }

  const handleSaveInvoice = async (draft: InvoiceDraft) => {
    if (!activeEntity) return
    const totals = calculateInvoiceTotals(draft.lines)
    const filename = buildInvoiceFilename(draft)
    const pdfBlob = generateInvoicePdfBlob(draft)
    const pdfBase64 = await blobToBase64(pdfBlob)
    const pdfFile = new File([pdfBlob], filename, { type: 'application/pdf' })

    try {
      await companyApi.uploadCompanyFiles(activeEntity.id, [pdfFile])
      try {
        await companyApi.updateCompanyFileMeta(activeEntity.id, filename, {
          category: 'Facture client',
          amountTTC: totals.totalTTC,
          date: draft.date,
          revolutMatched: false,
        })
      } catch {
        // Metadata update failure shouldn't fail an already-uploaded PDF
      }
      await refreshFiles()
      pushToast(
        'success',
        `Facture ${draft.number} sauvegardée sur Nextcloud (${activeEntity.name})`
      )
    } catch {
      const localDoc: LocalPendingDocument = {
        id: `local-inv-${Date.now()}`,
        entityId: activeEntity.id,
        name: filename,
        size: pdfBlob.size,
        mimeType: 'application/pdf',
        extension: 'pdf',
        category: 'Facture client',
        amountTTC: totals.totalTTC,
        date: draft.date,
        revolutMatched: false,
        storageStatus: 'local',
        pdfBase64,
        invoiceNumber: draft.number,
        clientName: draft.client.name,
        createdAt: new Date().toISOString(),
      }
      setLocalDocs(companyLocalStore.addLocalDoc(activeEntity.id, localDoc))
      pushToast(
        'info',
        `Nextcloud indisponible : facture ${draft.number} sauvegardée en local`
      )
    }
  }

  const handleSyncLocalToNextcloud = async (doc: DisplayDocument) => {
    if (!activeEntity || doc.storageStatus !== 'local' || !doc.pdfBase64) return
    setSyncingDocName(doc.name)
    try {
      const pdfFile = base64ToPdfFile(doc.pdfBase64, doc.name)
      await companyApi.uploadCompanyFiles(activeEntity.id, [pdfFile])
      try {
        await companyApi.updateCompanyFileMeta(activeEntity.id, doc.name, {
          category: doc.category,
          amountTTC: doc.amountTTC,
          date: doc.date,
          revolutMatched: doc.revolutMatched,
        })
      } catch {
        // ignore metadata error
      }
      setLocalDocs(companyLocalStore.removeLocalDoc(activeEntity.id, doc.name))
      await refreshFiles()
      pushToast('success', `"${doc.name}" envoyé sur Nextcloud avec succès`)
    } catch {
      pushToast(
        'error',
        `Nextcloud toujours inaccessible pour "${doc.name}". Le fichier reste conservé en local.`
      )
    } finally {
      setSyncingDocName(null)
    }
  }

  const handleDownloadDoc = async (doc: DisplayDocument) => {
    if (doc.storageStatus === 'local' && doc.pdfBase64) {
      downloadBase64Pdf(doc.pdfBase64, doc.name)
      return
    }
    await downloadDocument(doc.name)
  }

  const handleDeleteDoc = async (doc: DisplayDocument) => {
    if (doc.storageStatus === 'local') {
      if (!activeEntity) return
      setLocalDocs(companyLocalStore.removeLocalDoc(activeEntity.id, doc.name))
      pushToast('info', `Document local "${doc.name}" supprimé`)
      return
    }
    await deleteDocument(doc.name)
  }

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
      className={`relative flex-1 rounded-3xl p-6 transition-all duration-300 backdrop-blur-md flex flex-col border ${isDragOverSurface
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
              className={`p-3 rounded-2xl border flex items-center justify-between text-xs ${isDark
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
