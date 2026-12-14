import React, { useState } from 'react'
import { Building2, Home, User, Zap } from 'lucide-react'
import type { ActorCategory } from '../../../types/company'
import {
  MODELES_STRUCTURE,
  type ModeleStructure,
  type ParametresImpact,
} from '../../../data/structureTemplates'
import { ImpactModele, ModeleGrid, ReglesModele } from '../StructureModele'
import { ModalShell } from '../../common'

export interface AddActorSubmitPayload {
  name: string
  category: ActorCategory
  badge: string
  amount?: number
  subtitle?: string
  syncAsCompanyFolder: boolean
  modele?: ModeleStructure
  excludedRules: Set<string>
  impactParams: ParametresImpact
}

interface AddActorModalProps {
  mode: 'group' | 'schema'
  title: string
  isDark: boolean
  isSubmitting?: boolean
  errorMessage?: string | null
  onSubmit: (payload: AddActorSubmitPayload) => void | Promise<void>
  onFallbackLocal?: (payload: AddActorSubmitPayload) => void
  onClose: () => void
}

const GROUP_CATEGORIES = [
  { id: 'company' as ActorCategory, label: 'Entreprise', defaultBadge: 'SAS', icon: Building2 },
  { id: 'asset' as ActorCategory, label: 'Bien / SCI', defaultBadge: 'SCI', icon: Home },
  { id: 'person' as ActorCategory, label: 'Personne', defaultBadge: 'Dirigeant', icon: User },
]

const SCHEMA_CATEGORIES = [
  { id: 'company' as ActorCategory, label: 'Pôle', defaultBadge: 'Pôle', icon: Building2 },
  { id: 'client' as ActorCategory, label: 'Client', defaultBadge: 'Entrée', icon: Zap },
  { id: 'asset' as ActorCategory, label: 'Actif / Compte', defaultBadge: 'Compte', icon: Home },
  { id: 'person' as ActorCategory, label: 'Personne', defaultBadge: 'Rôle', icon: User },
]

export const AddActorModal: React.FC<AddActorModalProps> = ({
  mode,
  title,
  isDark,
  isSubmitting = false,
  errorMessage = null,
  onSubmit,
  onFallbackLocal,
  onClose,
}) => {
  const categories = mode === 'group' ? GROUP_CATEGORIES : SCHEMA_CATEGORIES
  const [name, setName] = useState('')
  const [category, setCategory] = useState<ActorCategory>('company')
  const [badge, setBadge] = useState(mode === 'group' ? 'SAS' : 'Pôle')
  const [amount, setAmount] = useState('')
  const [subtitle, setSubtitle] = useState('')
  const [syncAsCompanyFolder, setSyncAsCompanyFolder] = useState(mode === 'group')

  const [modeleId, setModeleId] = useState('sas-operationnelle')
  const [excludedRules, setExcludedRules] = useState<Set<string>>(new Set())
  const [impactMontant, setImpactMontant] = useState('100000')
  const [impactTmi, setImpactTmi] = useState(0.3)

  const modele = MODELES_STRUCTURE.find((m) => m.id === modeleId)
  const withTemplate = mode === 'group' && category === 'company' && syncAsCompanyFolder

  const impactParams: ParametresImpact = {
    montant: parseFloat(impactMontant) || 0,
    tmi: impactTmi,
    capital: parseFloat(amount) || modele?.capitalParDefaut || 0,
  }

  const handleSelectTemplate = (m: ModeleStructure | null) => {
    setExcludedRules(new Set())
    setModeleId(m ? m.id : '')
    if (m) {
      setBadge(m.type)
      setImpactMontant(String(m.montantParDefaut))
    }
  }

  const toggleRule = (ruleTitle: string) =>
    setExcludedRules((prev) => {
      const next = new Set(prev)
      if (next.has(ruleTitle)) next.delete(ruleTitle)
      else next.add(ruleTitle)
      return next
    })

  const buildPayload = (): AddActorSubmitPayload => {
    const parsedAmount = amount ? Number(amount) : undefined
    return {
      name: name.trim(),
      category,
      badge: badge.trim(),
      amount: Number.isFinite(parsedAmount) ? parsedAmount : undefined,
      subtitle: subtitle.trim() || undefined,
      syncAsCompanyFolder,
      modele: withTemplate ? modele : undefined,
      excludedRules,
      impactParams,
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || isSubmitting) return
    void onSubmit(buildPayload())
  }

  return (
    <ModalShell
      title={title}
      isDark={isDark}
      maxWidth={withTemplate ? '2xl' : 'md'}
      positioning="absolute"
      onClose={onClose}
      onSubmit={handleSubmit}
    >
      <div className={`grid ${mode === 'group' ? 'grid-cols-3' : 'grid-cols-4'} gap-2 mb-4`}>
        {categories.map(({ id, label, defaultBadge, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              setCategory(id)
              setBadge(defaultBadge)
            }}
            className={`flex flex-col items-center gap-1 p-2.5 rounded-2xl border text-[11px] font-semibold transition-all cursor-pointer ${
              category === id
                ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-300'
                : 'border-slate-200 dark:border-slate-700 hover:border-slate-300'
            }`}
          >
            <Icon size={mode === 'group' ? 18 : 16} />
            <span className="truncate max-w-full">{label}</span>
          </button>
        ))}
      </div>

      <div className="space-y-3">
        <div>
          <label className="block text-xs font-semibold mb-1">Nom</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoFocus={mode === 'schema'}
            placeholder={
              mode === 'schema'
                ? 'Ex : Compte Urssaf, Pôle R&D, Clients B2B...'
                : category === 'asset'
                  ? 'Ex : SCI Patrimoine'
                  : category === 'person'
                    ? 'Ex : Associé fondateur'
                    : 'Ex : SAS Conseil'
            }
            className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold mb-1">
              {mode === 'group' ? 'Type / Badge' : 'Badge'}
            </label>
            <input
              type="text"
              value={badge}
              onChange={(e) => setBadge(e.target.value)}
              placeholder={mode === 'group' ? 'SAS, Holding, SCI...' : 'Pôle, Compte, Entrée...'}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">
              {mode === 'group' ? 'Solde initial (€)' : 'Montant (€)'}
            </label>
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder={mode === 'group' ? '0' : 'Optionnel'}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        {mode === 'schema' && (
          <div>
            <label className="block text-xs font-semibold mb-1">
              Description courte (optionnel)
            </label>
            <input
              type="text"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder="Ex : Budget mensuel, Prestataire cloud..."
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        )}

        {mode === 'group' && category === 'company' && (
          <label className="flex items-center gap-2 pt-1 text-xs font-medium text-slate-600 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={syncAsCompanyFolder}
              onChange={(e) => setSyncAsCompanyFolder(e.target.checked)}
              className="rounded accent-indigo-600"
            />
            <span>Créer aussi la société et son dossier sur Nextcloud</span>
          </label>
        )}

        {withTemplate && (
          <div className="space-y-4 pt-2">
            <ModeleGrid
              modeleId={modeleId}
              onChoisir={handleSelectTemplate}
              isDark={isDark}
              compact
            />
            {modele && (
              <ReglesModele
                modele={modele}
                exclues={excludedRules}
                onBasculer={toggleRule}
                isDark={isDark}
              />
            )}
            {modele && (
              <ImpactModele
                modele={modele}
                parametres={impactParams}
                montant={impactMontant}
                onMontant={setImpactMontant}
                onTmi={setImpactTmi}
                isDark={isDark}
              />
            )}
          </div>
        )}
      </div>

      {errorMessage && (
        <div className="mt-4 p-3 rounded-2xl border border-red-200 bg-red-50 text-red-700 text-xs space-y-2">
          <p className="font-semibold">{errorMessage}</p>
          {onFallbackLocal && (
            <button
              type="button"
              onClick={() => onFallbackLocal(buildPayload())}
              className="px-3 py-1.5 rounded-xl bg-white border border-red-200 font-semibold hover:bg-red-100 cursor-pointer"
            >
              Ajouter seulement au graphe
            </button>
          )}
        </div>
      )}

      <div className="flex justify-end gap-2 mt-6">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 cursor-pointer"
        >
          Annuler
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white cursor-pointer"
        >
          {isSubmitting
            ? 'Création...'
            : mode === 'group'
              ? 'Ajouter'
              : 'Ajouter au schéma'}
        </button>
      </div>
    </ModalShell>
  )
}
