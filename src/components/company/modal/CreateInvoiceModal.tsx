import React, { useEffect, useMemo, useState } from 'react'
import { Eye, FileText, Loader2, Plus, X } from 'lucide-react'
import type { CompanyEntity } from '../../../types/company'
import type {
  InvoiceClient,
  InvoiceDraft,
  InvoiceIssuer,
  InvoiceLine,
  InvoiceNature,
} from '../../../types/invoice'
import { companyLocalStore } from '../../../services/companyLocalStore'
import {
  buildInvoiceFilename,
  calculateInvoiceTotals,
  generateInvoicePdfBlob,
} from '../../../services/invoicePdf'
import { InvoiceClientSection } from '../invoice/InvoiceClientSection'
import { InvoiceIssuerSection } from '../invoice/InvoiceIssuerSection'
import { InvoiceLinesSection } from '../invoice/InvoiceLinesSection'
import { InvoicePdfPreview } from '../invoice/InvoicePdfPreview'

function todayISO(): string {
  return new Date().toISOString().slice(0, 10)
}

function addDaysISO(iso: string, days: number): string {
  const d = new Date(iso + 'T12:00:00Z')
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

function createEmptyLine(): InvoiceLine {
  return {
    id: `line-${Math.random().toString(36).slice(2, 9)}`,
    description: '',
    quantity: 1,
    unitPriceHT: 0,
    tvaRate: 20,
  }
}

interface CreateInvoiceModalProps {
  isOpen: boolean
  theme?: 'light' | 'dark'
  entity: CompanyEntity
  existingDocNames: string[]
  onClose: () => void
  onSaveInvoice: (draft: InvoiceDraft) => Promise<void>
  onSyncClientsToNextcloud: (
    entityId: string,
    clients: InvoiceClient[]
  ) => Promise<boolean>
}

export const CreateInvoiceModal: React.FC<CreateInvoiceModalProps> = ({
  isOpen,
  theme = 'light',
  entity,
  existingDocNames,
  onClose,
  onSaveInvoice,
  onSyncClientsToNextcloud,
}) => {
  const isDark = theme === 'dark'

  const [clients, setClients] = useState<InvoiceClient[]>([])
  const [selectedClientId, setSelectedClientId] = useState('')
  const [showNewClientForm, setShowNewClientForm] = useState(false)
  const [issuer, setIssuer] = useState<InvoiceIssuer>(() =>
    companyLocalStore.getIssuer(entity)
  )

  const [invoiceNumber, setInvoiceNumber] = useState('')
  const [issueDate, setIssueDate] = useState(todayISO)
  const [dueDate, setDueDate] = useState(() => addDaysISO(todayISO(), 30))
  const [nature, setNature] = useState<InvoiceNature>('services')
  const [tvaDebits, setTvaDebits] = useState(false)
  const [notes, setNotes] = useState('')
  const [lines, setLines] = useState<InvoiceLine[]>([createEmptyLine()])

  const [formError, setFormError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)

  useEffect(() => {
    if (!isOpen) return
    const loadedClients = companyLocalStore.getClients(entity.id)
    setClients(loadedClients)
    setSelectedClientId(loadedClients[0]?.id ?? '')
    setShowNewClientForm(loadedClients.length === 0)
    setIssuer(companyLocalStore.getIssuer(entity))
    const today = todayISO()
    setIssueDate(today)
    setDueDate(addDaysISO(today, 30))
    setInvoiceNumber(
      companyLocalStore.nextInvoiceNumber(entity.id, existingDocNames)
    )
    setNature('services')
    setTvaDebits(false)
    setNotes('')
    setLines([createEmptyLine()])
    setFormError(null)
    setPreviewUrl(null)
  }, [isOpen, entity, existingDocNames])

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  const selectedClient = useMemo(
    () => clients.find((c) => c.id === selectedClientId) ?? null,
    [clients, selectedClientId]
  )
  const totals = useMemo(() => calculateInvoiceTotals(lines), [lines])

  if (!isOpen) return null

  const inputClass = `w-full px-3 py-2 rounded-xl border text-xs outline-none transition focus:ring-2 focus:ring-indigo-500 ${isDark
    ? 'bg-slate-800 border-slate-700 text-white placeholder:text-slate-500'
    : 'bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400'
    }`
  const labelClass = 'block text-[11px] font-semibold text-slate-400 mb-1'

  const handleCreateClient = async (newClient: InvoiceClient) => {
    const updated = companyLocalStore.upsertClient(entity.id, newClient)
    setClients(updated)
    setSelectedClientId(newClient.id)
    setShowNewClientForm(false)

    const synced = await onSyncClientsToNextcloud(entity.id, updated)
    if (synced) {
      const marked = updated.map((c) => ({ ...c, syncStatus: 'synced' as const }))
      companyLocalStore.saveClients(entity.id, marked)
      setClients(marked)
    }
  }

  const buildDraft = (): InvoiceDraft | null => {
    if (!selectedClient) {
      setFormError('Veuillez sélectionner ou ajouter un client avant de continuer.')
      return null
    }
    if (!invoiceNumber.trim()) {
      setFormError('Le numéro de facture est obligatoire.')
      return null
    }
    if (lines.length === 0 || lines.some((l) => !l.description.trim())) {
      setFormError('Chaque ligne de facture doit avoir une désignation.')
      return null
    }
    setFormError(null)
    companyLocalStore.saveIssuer(entity.id, issuer)
    return {
      number: invoiceNumber.trim(),
      date: issueDate,
      dueDate,
      nature,
      tvaDebits,
      issuer,
      client: selectedClient,
      lines,
      notes,
    }
  }

  const handlePreviewPdf = () => {
    const draft = buildDraft()
    if (!draft) return
    if (previewUrl) URL.revokeObjectURL(previewUrl)
    setPreviewUrl(URL.createObjectURL(generateInvoicePdfBlob(draft)))
  }

  const handleDownloadPreview = () => {
    const draft = buildDraft()
    if (!draft || !previewUrl) return
    const a = document.createElement('a')
    a.href = previewUrl
    a.download = buildInvoiceFilename(draft)
    document.body.appendChild(a)
    a.click()
    a.remove()
  }

  const handleSubmit = async () => {
    const draft = buildDraft()
    if (!draft) return
    setIsSaving(true)
    try {
      await onSaveInvoice(draft)
      onClose()
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs">
      <div
        className={`w-full max-h-[550px] max-w-4xl flex flex-col rounded-[32px] shadow-2xl border overflow-hidden ${isDark
          ? 'bg-slate-900 border-slate-700 text-white'
          : 'bg-white border-slate-200 text-slate-900'
          }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-500/15 text-indigo-500 flex items-center justify-center">
              <FileText size={20} />
            </div>
            <div>
              <h2 className="text-base font-bold">
                Créer une facture — {entity.name}
              </h2>
              <p className="text-[11px] text-slate-400">
                Carnet client dédié à {entity.name} · Génération PDF & sauvegarde
                Nextcloud (ou local si hors-ligne)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5 custom-scrollbar">
          {formError && (
            <div className="px-4 py-2.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs font-medium">
              {formError}
            </div>
          )}

          {previewUrl ? (
            <InvoicePdfPreview
              invoiceNumber={invoiceNumber}
              previewUrl={previewUrl}
              isDark={isDark}
              onDownload={handleDownloadPreview}
              onBack={() => {
                URL.revokeObjectURL(previewUrl)
                setPreviewUrl(null)
              }}
            />
          ) : (
            <>
              <InvoiceClientSection
                entity={entity}
                isDark={isDark}
                clients={clients}
                selectedClientId={selectedClientId}
                showNewClientForm={showNewClientForm}
                inputClass={inputClass}
                labelClass={labelClass}
                onToggleNewClientForm={() => setShowNewClientForm((p) => !p)}
                onSelectClient={setSelectedClientId}
                onCreateClient={handleCreateClient}
                onError={setFormError}
              />

              <InvoiceIssuerSection
                isDark={isDark}
                issuer={issuer}
                onChange={setIssuer}
                inputClass={inputClass}
                labelClass={labelClass}
              />

              {/* Invoice metadata */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className={labelClass}>N° de facture *</label>
                  <input
                    type="text"
                    value={invoiceNumber}
                    onChange={(e) => setInvoiceNumber(e.target.value)}
                    className={`${inputClass} font-mono font-semibold`}
                  />
                </div>
                <div>
                  <label className={labelClass}>Date d'émission</label>
                  <input
                    type="date"
                    value={issueDate}
                    onChange={(e) => setIssueDate(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Échéance</label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Nature</label>
                  <select
                    value={nature}
                    onChange={(e) => setNature(e.target.value as InvoiceNature)}
                    className={inputClass}
                  >
                    <option value="services">Prestations de services</option>
                    <option value="biens">Livraison de biens</option>
                    <option value="mixte">Mixte</option>
                  </select>
                </div>
              </div>

              <InvoiceLinesSection
                isDark={isDark}
                lines={lines}
                totals={totals}
                notes={notes}
                tvaDebits={tvaDebits}
                inputClass={inputClass}
                labelClass={labelClass}
                onAddLine={() => setLines((p) => [...p, createEmptyLine()])}
                onRemoveLine={(id) =>
                  setLines((p) =>
                    p.length > 1 ? p.filter((l) => l.id !== id) : p
                  )
                }
                onUpdateLine={(id, key, value) =>
                  setLines((p) =>
                    p.map((l) => (l.id === id ? { ...l, [key]: value } : l))
                  )
                }
                onNotesChange={setNotes}
                onTvaDebitsChange={setTvaDebits}
              />
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={handlePreviewPdf}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold border transition cursor-pointer ${isDark
              ? 'border-slate-700 text-slate-200 hover:bg-slate-800'
              : 'border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
          >
            <Eye size={14} />
            <span>Preview PDF</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="button"
              onClick={() => void handleSubmit()}
              disabled={isSaving}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-[#111827] text-white text-xs font-semibold hover:bg-black disabled:opacity-60 transition shadow-md cursor-pointer"
            >
              {isSaving ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <Plus size={14} />
              )}
              <span>{isSaving ? 'Sauvegarde...' : 'Ajouter'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
