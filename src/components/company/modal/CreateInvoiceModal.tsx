import React, { useEffect, useMemo, useState } from 'react'
import {
  Building2,
  Check,
  ChevronDown,
  ChevronUp,
  Download,
  Eye,
  FileText,
  Loader2,
  Plus,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react'
import type { CompanyEntity } from '../../../types/company'
import type {
  InvoiceClient,
  InvoiceDraft,
  InvoiceIssuer,
  InvoiceLine,
  InvoiceNature,
  VatRate,
} from '../../../types/invoice'
import { companyLocalStore } from '../../../services/companyLocalStore'
import {
  buildInvoiceFilename,
  calculateInvoiceTotals,
  generateInvoicePdfBlob,
} from '../../../services/invoicePdf'

const VAT_RATES: VatRate[] = [20, 10, 5.5, 2.1, 0]

function todayISO(): string {
  return new Date().toISOString().slice(0, 10)
}

function addDaysISO(iso: string, days: number): string {
  const d = new Date(iso + 'T12:00:00Z')
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

function fmtCurrency(val: number): string {
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(val)
}

interface CreateInvoiceModalProps {
  isOpen: boolean
  theme?: 'light' | 'dark'
  entity: CompanyEntity
  existingDocNames: string[]
  onClose: () => void
  onSaveInvoice: (draft: InvoiceDraft) => Promise<void>
  onSyncClientsToNextcloud: (entityId: string, clients: InvoiceClient[]) => Promise<boolean>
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
  const [selectedClientId, setSelectedClientId] = useState<string>('')
  const [showNewClientForm, setShowNewClientForm] = useState(false)

  // New client form fields
  const [cName, setCName] = useState('')
  const [cContact, setCContact] = useState('')
  const [cEmail, setCEmail] = useState('')
  const [cPhone, setCPhone] = useState('')
  const [cSiren, setCSiren] = useState('')
  const [cTva, setCTva] = useState('')
  const [cAddress, setCAddress] = useState('')
  const [cPostal, setCPostal] = useState('')
  const [cCity, setCCity] = useState('')

  // Issuer section
  const [showIssuer, setShowIssuer] = useState(false)
  const [issuer, setIssuer] = useState<InvoiceIssuer>(() =>
    companyLocalStore.getIssuer(entity)
  )

  // Invoice header & lines
  const [invoiceNumber, setInvoiceNumber] = useState('')
  const [issueDate, setIssueDate] = useState(todayISO)
  const [dueDate, setDueDate] = useState(() => addDaysISO(todayISO(), 30))
  const [nature, setNature] = useState<InvoiceNature>('services')
  const [tvaDebits, setTvaDebits] = useState(false)
  const [notes, setNotes] = useState('')
  const [lines, setLines] = useState<InvoiceLine[]>([
    {
      id: `line-${Date.now()}`,
      description: '',
      quantity: 1,
      unitPriceHT: 0,
      tvaRate: 20,
    },
  ])

  const [formError, setFormError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)

  // Initialize modal state whenever opened or active entity changes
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
    setLines([
      {
        id: `line-${Date.now()}`,
        description: '',
        quantity: 1,
        unitPriceHT: 0,
        tvaRate: 20,
      },
    ])
    setFormError(null)
    setPreviewUrl(null)
  }, [isOpen, entity, existingDocNames])

  // Cleanup preview blob URL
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

  const inputClass = `w-full px-3 py-2 rounded-xl border text-xs outline-none transition focus:ring-2 focus:ring-indigo-500 ${
    isDark
      ? 'bg-slate-800 border-slate-700 text-white placeholder:text-slate-500'
      : 'bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400'
  }`

  const labelClass = 'block text-[11px] font-semibold text-slate-400 mb-1'

  const handleAddClient = async () => {
    if (!cName.trim()) {
      setFormError('Le nom du client est obligatoire.')
      return
    }
    setFormError(null)
    const newClient: InvoiceClient = {
      id: `cli-${Date.now()}`,
      entityId: entity.id,
      name: cName.trim(),
      contact: cContact.trim() || undefined,
      email: cEmail.trim() || undefined,
      phone: cPhone.trim() || undefined,
      siren: cSiren.replace(/\s+/g, ''),
      tvaIntracom: cTva.replace(/\s+/g, '') || undefined,
      address: cAddress.trim(),
      postalCode: cPostal.trim() || undefined,
      city: cCity.trim() || undefined,
      syncStatus: 'local',
      updatedAt: new Date().toISOString(),
    }

    const updated = companyLocalStore.upsertClient(entity.id, newClient)
    setClients(updated)
    setSelectedClientId(newClient.id)
    setShowNewClientForm(false)

    // Reset new client inputs
    setCName('')
    setCContact('')
    setCEmail('')
    setCPhone('')
    setCSiren('')
    setCTva('')
    setCAddress('')
    setCPostal('')
    setCCity('')

    // Try syncing entity clients list to Nextcloud; stays local if offline
    const synced = await onSyncClientsToNextcloud(entity.id, updated)
    if (synced) {
      const marked = updated.map((c) => ({ ...c, syncStatus: 'synced' as const }))
      companyLocalStore.saveClients(entity.id, marked)
      setClients(marked)
    }
  }

  const updateLine = <K extends keyof InvoiceLine>(
    id: string,
    key: K,
    value: InvoiceLine[K]
  ) => {
    setLines((prev) =>
      prev.map((l) => (l.id === id ? { ...l, [key]: value } : l))
    )
  }

  const addLine = () => {
    setLines((prev) => [
      ...prev,
      {
        id: `line-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        description: '',
        quantity: 1,
        unitPriceHT: 0,
        tvaRate: 20,
      },
    ])
  }

  const removeLine = (id: string) => {
    setLines((prev) => (prev.length > 1 ? prev.filter((l) => l.id !== id) : prev))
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
    const blob = generateInvoicePdfBlob(draft)
    if (previewUrl) URL.revokeObjectURL(previewUrl)
    const url = URL.createObjectURL(blob)
    setPreviewUrl(url)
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
        className={`w-full max-w-4xl max-h-[90vh] flex flex-col rounded-[32px] shadow-2xl border overflow-hidden ${
          isDark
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
                Carnet client dédié à {entity.name} · Génération PDF & sauvegarde Nextcloud (ou local si hors-ligne)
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

          {/* PDF Preview Mode */}
          {previewUrl ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-indigo-500">
                  Aperçu PDF de la facture {invoiceNumber}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleDownloadPreview}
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
                    onClick={() => {
                      URL.revokeObjectURL(previewUrl)
                      setPreviewUrl(null)
                    }}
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
          ) : (
            <>
              {/* 1. Client selection / creation (scoped to activeEntity) */}
              <div
                className={`p-4 rounded-2xl border space-y-3 ${
                  isDark
                    ? 'bg-slate-800/50 border-slate-700/70'
                    : 'bg-slate-50/80 border-slate-200/80'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    1. Client ({entity.name})
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowNewClientForm((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-indigo-500/15 text-indigo-500 hover:bg-indigo-500 hover:text-white transition cursor-pointer"
                  >
                    <UserPlus size={13} />
                    {showNewClientForm ? 'Sélectionner un client existant' : 'Ajouter un client'}
                  </button>
                </div>

                {!showNewClientForm ? (
                  <div className="space-y-2.5">
                    {clients.length > 0 ? (
                      <>
                        <select
                          value={selectedClientId}
                          onChange={(e) => setSelectedClientId(e.target.value)}
                          className={inputClass}
                        >
                          {clients.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                              {c.siren ? ` (SIREN ${c.siren})` : ''}
                              {c.city ? ` — ${c.city}` : ''}
                            </option>
                          ))}
                        </select>
                        {selectedClient && (
                          <div
                            className={`flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl text-[11px] ${
                              isDark ? 'bg-slate-900/60 text-slate-300' : 'bg-white text-slate-600'
                            }`}
                          >
                            <div>
                              <span className="font-semibold">{selectedClient.name}</span>
                              {selectedClient.address && ` · ${selectedClient.address}`}
                              {selectedClient.postalCode || selectedClient.city
                                ? ` ${selectedClient.postalCode ?? ''} ${selectedClient.city ?? ''}`
                                : ''}
                              {selectedClient.siren && ` · SIREN ${selectedClient.siren}`}
                            </div>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                                selectedClient.syncStatus === 'synced'
                                  ? 'bg-emerald-500/15 text-emerald-500'
                                  : 'bg-amber-500/15 text-amber-500'
                              }`}
                            >
                              {selectedClient.syncStatus === 'synced' ? 'Synchronisé' : 'Local'}
                            </span>
                          </div>
                        )}
                      </>
                    ) : (
                      <p className="text-xs text-slate-400">
                        Aucun client enregistré pour {entity.name}. Cliquez sur « Ajouter un client ».
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
                    <div>
                      <label className={labelClass}>Nom / Raison sociale *</label>
                      <input
                        type="text"
                        value={cName}
                        onChange={(e) => setCName(e.target.value)}
                        placeholder="Ex : Acme SAS"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Contact</label>
                      <input
                        type="text"
                        value={cContact}
                        onChange={(e) => setCContact(e.target.value)}
                        placeholder="Prénom Nom"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Email</label>
                      <input
                        type="email"
                        value={cEmail}
                        onChange={(e) => setCEmail(e.target.value)}
                        placeholder="facturation@client.fr"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>SIREN</label>
                      <input
                        type="text"
                        value={cSiren}
                        onChange={(e) => setCSiren(e.target.value)}
                        placeholder="9 chiffres"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>TVA intracom.</label>
                      <input
                        type="text"
                        value={cTva}
                        onChange={(e) => setCTva(e.target.value)}
                        placeholder="FR..."
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Téléphone</label>
                      <input
                        type="tel"
                        value={cPhone}
                        onChange={(e) => setCPhone(e.target.value)}
                        placeholder="+33 6..."
                        className={inputClass}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className={labelClass}>Adresse</label>
                      <input
                        type="text"
                        value={cAddress}
                        onChange={(e) => setCAddress(e.target.value)}
                        placeholder="10 rue de la Paix"
                        className={inputClass}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className={labelClass}>Code postal</label>
                        <input
                          type="text"
                          value={cPostal}
                          onChange={(e) => setCPostal(e.target.value)}
                          placeholder="75001"
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>Ville</label>
                        <input
                          type="text"
                          value={cCity}
                          onChange={(e) => setCCity(e.target.value)}
                          placeholder="Paris"
                          className={inputClass}
                        />
                      </div>
                    </div>
                    <div className="sm:col-span-2 lg:col-span-3 flex justify-end">
                      <button
                        type="button"
                        onClick={() => void handleAddClient()}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 text-white text-xs font-semibold hover:bg-emerald-600 cursor-pointer"
                      >
                        <Check size={14} />
                        Enregistrer ce client pour {entity.name}
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Collapsible Issuer details */}
              <div
                className={`rounded-2xl border ${
                  isDark ? 'border-slate-800 bg-slate-800/30' : 'border-slate-200/80 bg-slate-50/50'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setShowIssuer((prev) => !prev)}
                  className="w-full flex items-center justify-between px-4 py-2.5 text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2">
                    <Building2 size={14} className="text-indigo-500" />
                    Mentions société émettrice ({issuer.name})
                  </span>
                  {showIssuer ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                </button>
                {showIssuer && (
                  <div className="px-4 pb-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className={labelClass}>Raison sociale</label>
                      <input
                        type="text"
                        value={issuer.name}
                        onChange={(e) => setIssuer((p) => ({ ...p, name: e.target.value }))}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Forme juridique</label>
                      <input
                        type="text"
                        value={issuer.legalForm}
                        onChange={(e) => setIssuer((p) => ({ ...p, legalForm: e.target.value }))}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Capital (€)</label>
                      <input
                        type="text"
                        value={issuer.capital}
                        onChange={(e) => setIssuer((p) => ({ ...p, capital: e.target.value }))}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>SIREN</label>
                      <input
                        type="text"
                        value={issuer.siren}
                        onChange={(e) => setIssuer((p) => ({ ...p, siren: e.target.value }))}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>TVA intracom.</label>
                      <input
                        type="text"
                        value={issuer.tvaIntracom}
                        onChange={(e) => setIssuer((p) => ({ ...p, tvaIntracom: e.target.value }))}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>RCS</label>
                      <input
                        type="text"
                        value={issuer.rcs}
                        onChange={(e) => setIssuer((p) => ({ ...p, rcs: e.target.value }))}
                        className={inputClass}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className={labelClass}>Adresse complète</label>
                      <input
                        type="text"
                        value={issuer.address}
                        onChange={(e) => setIssuer((p) => ({ ...p, address: e.target.value }))}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>IBAN</label>
                      <input
                        type="text"
                        value={issuer.iban}
                        onChange={(e) => setIssuer((p) => ({ ...p, iban: e.target.value }))}
                        className={inputClass}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* 2. Invoice metadata */}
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

              {/* 3. Invoice lines */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    2. Lignes de la facture
                  </span>
                  <button
                    type="button"
                    onClick={addLine}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold bg-indigo-500/15 text-indigo-500 hover:bg-indigo-500 hover:text-white transition cursor-pointer"
                  >
                    <Plus size={13} />
                    Ajouter une ligne
                  </button>
                </div>

                <div className="space-y-2">
                  {lines.map((line) => {
                    const lineHT = (Number(line.quantity) || 0) * (Number(line.unitPriceHT) || 0)
                    return (
                      <div
                        key={line.id}
                        className={`grid grid-cols-12 gap-2 items-center p-2.5 rounded-2xl border ${
                          isDark
                            ? 'bg-slate-800/50 border-slate-700/60'
                            : 'bg-slate-50/70 border-slate-200/70'
                        }`}
                      >
                        <div className="col-span-12 sm:col-span-5">
                          <input
                            type="text"
                            placeholder="Désignation de la prestation ou produit"
                            value={line.description}
                            onChange={(e) => updateLine(line.id, 'description', e.target.value)}
                            className={inputClass}
                          />
                        </div>
                        <div className="col-span-3 sm:col-span-2">
                          <input
                            type="number"
                            min={0}
                            step="0.01"
                            placeholder="Qté"
                            aria-label="Quantité"
                            value={line.quantity}
                            onChange={(e) =>
                              updateLine(line.id, 'quantity', Number(e.target.value) || 0)
                            }
                            className={`${inputClass} text-right font-mono`}
                          />
                        </div>
                        <div className="col-span-4 sm:col-span-2">
                          <input
                            type="number"
                            min={0}
                            step="0.01"
                            placeholder="PU HT €"
                            aria-label="Prix unitaire HT"
                            value={line.unitPriceHT}
                            onChange={(e) =>
                              updateLine(line.id, 'unitPriceHT', Number(e.target.value) || 0)
                            }
                            className={`${inputClass} text-right font-mono`}
                          />
                        </div>
                        <div className="col-span-3 sm:col-span-2">
                          <select
                            aria-label="TVA"
                            value={line.tvaRate}
                            onChange={(e) =>
                              updateLine(line.id, 'tvaRate', Number(e.target.value) as VatRate)
                            }
                            className={inputClass}
                          >
                            {VAT_RATES.map((rate) => (
                              <option key={rate} value={rate}>
                                TVA {String(rate).replace('.', ',')} %
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="col-span-2 sm:col-span-1 flex items-center justify-end gap-1">
                          <span className="hidden lg:inline text-[11px] font-mono font-semibold">
                            {Math.round(lineHT)}€
                          </span>
                          <button
                            type="button"
                            onClick={() => removeLine(line.id)}
                            disabled={lines.length === 1}
                            title="Retirer la ligne"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 disabled:opacity-30 cursor-pointer"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* Totals + Notes */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                <div className="space-y-2">
                  <label className={labelClass}>Notes / conditions de règlement</label>
                  <textarea
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Ex : Paiement par virement bancaire sous 30 jours..."
                    className={inputClass}
                  />
                  <label className="inline-flex items-center gap-2 text-xs text-slate-500 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={tvaDebits}
                      onChange={(e) => setTvaDebits(e.target.checked)}
                      className="rounded accent-indigo-600"
                    />
                    <span>TVA acquittée sur les débits</span>
                  </label>
                </div>

                <div
                  className={`p-4 rounded-2xl border space-y-2 text-xs ${
                    isDark
                      ? 'bg-slate-800/70 border-slate-700'
                      : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="flex justify-between">
                    <span className="text-slate-400">Total HT</span>
                    <span className="font-mono font-semibold">{fmtCurrency(totals.totalHT)}</span>
                  </div>
                  {totals.vatBreakdown.map((v) => (
                    <div key={v.rate} className="flex justify-between text-[11px] text-slate-400">
                      <span>TVA {String(v.rate).replace('.', ',')} %</span>
                      <span className="font-mono">{fmtCurrency(v.tva)}</span>
                    </div>
                  ))}
                  <div className="pt-2 border-t border-slate-200 dark:border-slate-700 flex justify-between items-center">
                    <span className="font-bold text-sm">Total TTC</span>
                    <span className="font-mono font-extrabold text-base text-indigo-500">
                      {fmtCurrency(totals.totalTTC)}
                    </span>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={handlePreviewPdf}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold border transition cursor-pointer ${
              isDark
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
              {isSaving ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
              <span>{isSaving ? 'Sauvegarde...' : 'Ajouter'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
