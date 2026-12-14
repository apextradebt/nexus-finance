import { useEffect, useMemo, useRef, useState } from 'react'
import { useCompany } from '../../../context/CompanyContext'
import { companyApi } from '../../../services/companyApi'
import {
  companyLocalStore,
  HIDDEN_CLIENTS_FILENAME,
} from '../../../services/companyLocalStore'
import {
  base64ToPdfBlob,
  base64ToPdfFile,
  blobToBase64,
  buildInvoiceFilename,
  calculateInvoiceTotals,
  downloadBase64Pdf,
  generateInvoicePdfBlob,
} from '../../../services/invoicePdf'
import type { CompanyDocument } from '../../../types/company'
import type {
  InvoiceClient,
  InvoiceDraft,
  LocalPendingDocument,
} from '../../../types/invoice'
import type { DisplayDocument } from './fileHelpers'

export function useCompanyFiles() {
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
    activeEntity ? companyLocalStore.getLocalDocs(activeEntity.id) : [],
  )
  const [syncingDocName, setSyncingDocName] = useState<string | null>(null)

  const fileInputRef = useRef<HTMLInputElement>(null)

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
    [mergedDocs],
  )

  const filteredDocs = useMemo(
    () =>
      mergedDocs.filter((doc) => {
        const matchesSearch =
          doc.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (doc.clientName ?? '').toLowerCase().includes(searchQuery.toLowerCase())
        const matchesCat =
          categoryFilter === 'all' || doc.category === categoryFilter
        return matchesSearch && matchesCat
      }),
    [mergedDocs, searchQuery, categoryFilter],
  )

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
    },
  ) => {
    if (!activeEntity) return
    if (doc.storageStatus === 'local') {
      const updated = localDocs.map((d) =>
        d.name === doc.name ? { ...d, ...meta } : d,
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
          item.id === batchId ? { ...item, progress: percent } : item,
        ),
      )
    })
    setUploadingBatch((prev) => prev.filter((item) => item.id !== batchId))
  }

  const handleSyncClientsToNextcloud = async (
    entityId: string,
    clients: InvoiceClient[],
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
        `Facture ${draft.number} sauvegardée sur Nextcloud (${activeEntity.name})`,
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
        `Nextcloud indisponible : facture ${draft.number} sauvegardée en local`,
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
        `Nextcloud toujours inaccessible pour "${doc.name}". Le fichier reste conservé en local.`,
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

  return {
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
  }
}
