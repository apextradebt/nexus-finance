import { useState } from 'react'
import { Check, UserPlus } from 'lucide-react'
import type { CompanyEntity } from '../../../types/company'
import type { InvoiceClient } from '../../../types/invoice'

interface InvoiceClientSectionProps {
  entity: CompanyEntity
  isDark: boolean
  clients: InvoiceClient[]
  selectedClientId: string
  showNewClientForm: boolean
  inputClass: string
  labelClass: string
  onToggleNewClientForm: () => void
  onSelectClient: (id: string) => void
  onCreateClient: (client: InvoiceClient) => Promise<void>
  onError: (msg: string | null) => void
}

export function InvoiceClientSection({
  entity,
  isDark,
  clients,
  selectedClientId,
  showNewClientForm,
  inputClass,
  labelClass,
  onToggleNewClientForm,
  onSelectClient,
  onCreateClient,
  onError,
}: InvoiceClientSectionProps) {
  const [cName, setCName] = useState('')
  const [cContact, setCContact] = useState('')
  const [cEmail, setCEmail] = useState('')
  const [cPhone, setCPhone] = useState('')
  const [cSiren, setCSiren] = useState('')
  const [cTva, setCTva] = useState('')
  const [cAddress, setCAddress] = useState('')
  const [cPostal, setCPostal] = useState('')
  const [cCity, setCCity] = useState('')

  const selectedClient = clients.find((c) => c.id === selectedClientId) ?? null

  const handleSave = async () => {
    if (!cName.trim()) {
      onError('Le nom du client est obligatoire.')
      return
    }
    onError(null)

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

    await onCreateClient(newClient)
    setCName('')
    setCContact('')
    setCEmail('')
    setCPhone('')
    setCSiren('')
    setCTva('')
    setCAddress('')
    setCPostal('')
    setCCity('')
  }

  return (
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
          onClick={onToggleNewClientForm}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-indigo-500/15 text-indigo-500 hover:bg-indigo-500 hover:text-white transition cursor-pointer"
        >
          <UserPlus size={13} />
          {showNewClientForm
            ? 'Sélectionner un client existant'
            : 'Ajouter un client'}
        </button>
      </div>

      {!showNewClientForm ? (
        <div className="space-y-2.5">
          {clients.length > 0 ? (
            <>
              <select
                value={selectedClientId}
                onChange={(e) => onSelectClient(e.target.value)}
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
                    isDark
                      ? 'bg-slate-900/60 text-slate-300'
                      : 'bg-white text-slate-600'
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
                    {selectedClient.syncStatus === 'synced'
                      ? 'Synchronisé'
                      : 'Local'}
                  </span>
                </div>
              )}
            </>
          ) : (
            <p className="text-xs text-slate-400">
              Aucun client enregistré pour {entity.name}. Cliquez sur « Ajouter
              un client ».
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
              onClick={() => void handleSave()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 text-white text-xs font-semibold hover:bg-emerald-600 cursor-pointer"
            >
              <Check size={14} />
              Enregistrer ce client pour {entity.name}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
