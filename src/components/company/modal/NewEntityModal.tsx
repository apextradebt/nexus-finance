import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Building2, CreditCard, Euro } from 'lucide-react'
import { useCompany } from '../../../context/CompanyContext'
import type { EntityType, TaxRegime } from '../../../types/company'
import { MODELES_STRUCTURE, optionsDeCreation, type ModeleStructure } from '../../../data/structureTemplates'
import { ImpactModele, ModeleGrid, ReglesModele } from '../StructureModele'

interface NewEntityModalProps {
  theme?: 'light' | 'dark'
}

export const NewEntityModal: React.FC<NewEntityModalProps> = ({ theme = 'light' }) => {
  const { isNewEntityModalOpen, setIsNewEntityModalOpen, createEntity, entities } = useCompany()

  const [modeleId, setModeleId] = useState<string>('sas-operationnelle')
  const [name, setName] = useState('')
  const [type, setType] = useState<EntityType>('SAS')
  const [manager, setManager] = useState('Marc Delattre')
  const [capital, setCapital] = useState('10000')
  const [taxRegime, setTaxRegime] = useState<TaxRegime | string>('IS Standard')
  const [parentEntityId, setParentEntityId] = useState('')
  const [revolutIban, setRevolutIban] = useState('FR76 1005 7000 0567 8901 2345 678')
  const [reglesExclues, setReglesExclues] = useState<Set<string>>(new Set())
  const [montant, setMontant] = useState('100000')
  const [tmi, setTmi] = useState(0.3)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const isDark = theme === 'dark'
  const modele: ModeleStructure | undefined = MODELES_STRUCTURE.find((m) => m.id === modeleId)
  const parametres = { montant: parseFloat(montant) || 0, tmi, capital: parseFloat(capital) || 0 }

  if (!isNewEntityModalOpen) return null

  const choisirModele = (m: ModeleStructure | null) => {
    setReglesExclues(new Set())
    if (!m) {
      setModeleId('')
      return
    }
    setModeleId(m.id)
    setType(m.type)
    setTaxRegime(m.taxRegime)
    setCapital(String(m.capitalParDefaut))
    setMontant(String(m.montantParDefaut))
    if (!m.avecMere) setParentEntityId('')
  }

  const basculerRegle = (titre: string) =>
    setReglesExclues((prev) => {
      const s = new Set(prev)
      if (s.has(titre)) s.delete(titre)
      else s.add(titre)
      return s
    })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || isSubmitting) return
    setIsSubmitting(true)
    const created = await createEntity(
      name.trim(),
      type,
      manager.trim(),
      type === 'Compte perso' ? 0 : parseFloat(capital) || 10000,
      taxRegime as TaxRegime,
      revolutIban.trim(),
      undefined,
      modele ? modele.accroche : undefined,
      optionsDeCreation(modele, reglesExclues, parametres, parentEntityId)
    )
    setIsSubmitting(false)
    if (created) {
      setName('')
      setIsNewEntityModalOpen(false)
    }
  }

  const champ = `w-full px-3 py-2 rounded-xl text-xs border focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
    isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
  }`
  const etiquette = 'block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1'

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          className={`w-full max-w-3xl max-h-[92vh] overflow-y-auto custom-scrollbar rounded-[36px] p-6 sm:p-8 shadow-2xl border backdrop-blur-xl ${
            isDark
              ? 'bg-slate-900/95 border-slate-700/70 text-slate-100'
              : 'bg-white/95 border-slate-200 text-slate-800'
          }`}
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
                <Building2 size={20} />
              </div>
              <div>
                <h2 className="text-base font-bold">Nouvelle entreprise / Structure</h2>
                <p className="text-xs text-slate-400">Ajout d'une entité juridique au groupe</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsNewEntityModalOpen(false)}
              className="p-1 rounded-full text-slate-400 hover:text-slate-800 dark:hover:text-white cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="py-4 space-y-5">
            <ModeleGrid modeleId={modeleId} onChoisir={choisirModele} isDark={isDark} />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* Type de structure */}
              <div>
                <label className={etiquette}>Type de structure *</label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value as EntityType)}
                  className={`${champ} font-medium cursor-pointer`}
                >
                  <option value="Holding">Holding</option>
                  <option value="SAS">SAS</option>
                  <option value="SCI">SCI</option>
                  <option value="SARL">SARL</option>
                  <option value="EURL">EURL</option>
                  <option value="Compte perso">Compte perso (associé)</option>
                </select>
              </div>

              {/* Nom de la société */}
              <div className="sm:col-span-2">
                <label className={etiquette}>{type === 'Compte perso' ? 'Nom du compte *' : 'Nom de la société *'}</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={type === 'Compte perso' ? 'Ex : Compte perso de Tom' : 'Ex: SAS Logistique & Supply'}
                  className={champ}
                  autoFocus
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* Gérant / Président */}
              <div>
                <label className={etiquette}>{type === 'Compte perso' ? 'Titulaire' : 'Gérant / Président'}</label>
                <input
                  type="text"
                  value={manager}
                  onChange={(e) => setManager(e.target.value)}
                  placeholder="Nom du représentant"
                  className={champ}
                />
              </div>

              {/* Capital social (€) */}
              {type !== 'Compte perso' && (
                <div>
                  <label className={etiquette}>Capital social (€)</label>
                  <div className="relative">
                    <Euro size={13} className="absolute left-3 top-2.5 text-slate-400" />
                    <input
                      type="number"
                      value={capital}
                      onChange={(e) => setCapital(e.target.value)}
                      placeholder="100000"
                      className={`${champ} !pl-8`}
                    />
                  </div>
                </div>
              )}

              {/* Société mère */}
              {type !== 'Compte perso' && (
                <div>
                  <label className={etiquette}>Détenue par</label>
                  <select value={parentEntityId} onChange={(e) => setParentEntityId(e.target.value)} className={`${champ} cursor-pointer`}>
                    <option value="">Les associés en direct</option>
                    {entities
                      .filter((en) => en.type !== 'Compte perso')
                      .map((en) => (
                        <option key={en.id} value={en.id}>
                          {en.name} ({en.type})
                        </option>
                      ))}
                  </select>
                </div>
              )}
            </div>

            {/* Régime fiscal */}
            <div>
              <label className={etiquette}>Régime fiscal *</label>
              <select
                value={taxRegime}
                onChange={(e) => setTaxRegime(e.target.value as TaxRegime)}
                className={`${champ} font-medium cursor-pointer`}
              >
                <option value="IS - Régime Mère-Fille">IS - Régime Mère-Fille (Exonération 95% dividendes)</option>
                <option value="IS Standard">IS Standard (15 % jusqu'à 42 500 €, puis 25 %)</option>
                <option value="IR">IR (Transparence fiscale / Impôt sur le revenu)</option>
              </select>
            </div>

            {modele && <ReglesModele modele={modele} exclues={reglesExclues} onBasculer={basculerRegle} isDark={isDark} />}

            {modele && (
              <ImpactModele
                modele={modele}
                parametres={parametres}
                montant={montant}
                onMontant={setMontant}
                onTmi={setTmi}
                isDark={isDark}
              />
            )}

            {/* ID / IBAN compte Revolut Pro */}
            <div>
              <label className={`${etiquette} flex items-center gap-1.5`}>
                <CreditCard size={13} />
                {type === 'Compte perso' ? 'IBAN du compte personnel' : 'ID / IBAN compte Revolut Business'}
              </label>
              <input
                type="text"
                value={revolutIban}
                onChange={(e) => setRevolutIban(e.target.value)}
                placeholder="FR76 1005 7000 ..."
                className={`${champ} font-mono !px-3.5`}
              />
              <p className="text-[11px] text-slate-400 mt-1">
                Connexion automatique aux flux d'encaissement et de décaissement Revolut Business API.
              </p>
            </div>

            {/* Actions */}
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsNewEntityModalOpen(false)}
                className="px-4 py-2 text-xs text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={!name.trim() || isSubmitting}
                className="px-6 py-2 bg-[#111827] text-white text-xs font-semibold rounded-full hover:bg-black disabled:opacity-40 shadow-md cursor-pointer"
              >
                {isSubmitting ? 'Création sur Nextcloud...' : 'Créer la structure'}
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  )
}
