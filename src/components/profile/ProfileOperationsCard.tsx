import React, { useState } from 'react'
import { ArrowDownRight, ArrowUpRight, Plus, Trash2, User } from 'lucide-react'
import { ConfirmDialog } from '../common/ConfirmDialog'
import type { PersonalPnLEntry } from './presets'
import { formatEur, getCardClass, getInputClass, getSubtleText } from './StyleClass'

interface ProfileOperationsCardProps {
  theme: 'light' | 'dark'
  entries: PersonalPnLEntry[]
  onAddEntry: (entry: PersonalPnLEntry) => void
  onDeleteEntry: (id: string) => void
}

export default function ProfileOperationsCard({
  theme,
  entries,
  onAddEntry,
  onDeleteEntry,
}: ProfileOperationsCardProps) {
  const isDark = theme === 'dark'
  const cardClass = getCardClass(isDark)
  const subtleText = getSubtleText(isDark)
  const inputClass = getInputClass(isDark)

  const [showAddForm, setShowAddForm] = useState(false)
  const [pendingDelete, setPendingDelete] = useState<PersonalPnLEntry | null>(null)
  const [newLabel, setNewLabel] = useState('')
  const [newCategory, setNewCategory] = useState('Actions')
  const [newType, setNewType] = useState<'gain' | 'perte'>('gain')
  const [newAmount, setNewAmount] = useState('')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const numeric = Number.parseFloat(newAmount.replace(',', '.'))
    if (!newLabel.trim() || Number.isNaN(numeric) || numeric <= 0) return

    const signedAmount = newType === 'gain' ? Math.abs(numeric) : -Math.abs(numeric)
    const today = new Date().toISOString().slice(0, 10)

    onAddEntry({
      id: `pnl-${Date.now()}`,
      label: newLabel.trim(),
      category: newCategory,
      date: today,
      amount: signedAmount,
    })

    setNewLabel('')
    setNewAmount('')
    setShowAddForm(false)
  }

  return (
    <section className={`${cardClass} flex flex-col lg:col-span-2`}>
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <User size={17} className="text-indigo-500" />
          <h2 className="text-base font-semibold">Mes opérations</h2>
        </div>
        <button
          type="button"
          onClick={() => setShowAddForm((prev) => !prev)}
          className="inline-flex items-center gap-1 rounded-xl bg-indigo-500/15 px-3 py-1.5 text-xs font-semibold text-indigo-500 transition hover:bg-indigo-500 hover:text-white"
        >
          <Plus size={14} />
          Ajouter
        </button>
      </div>

      {showAddForm && (
        <form
          onSubmit={handleSubmit}
          className={`mb-4 space-y-2.5 rounded-2xl p-3.5 ${
            isDark ? 'bg-slate-800/80' : 'bg-slate-100/80'
          }`}
        >
          <input
            type="text"
            placeholder="Libellé (ex: Plus-value ETF)"
            value={newLabel}
            onChange={(e) => setNewLabel(e.target.value)}
            className={inputClass}
            required
          />
          <div className="grid grid-cols-2 gap-2">
            <select
              value={newType}
              onChange={(e) => setNewType(e.target.value as 'gain' | 'perte')}
              className={inputClass}
            >
              <option value="gain">Gain (+)</option>
              <option value="perte">Perte (-)</option>
            </select>
            <input
              type="number"
              min="1"
              step="0.01"
              placeholder="Montant (€)"
              value={newAmount}
              onChange={(e) => setNewAmount(e.target.value)}
              className={inputClass}
              required
            />
          </div>
          <div className="flex items-center gap-2">
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              className={inputClass}
            >
              <option value="Actions">Actions</option>
              <option value="ETF">ETF</option>
              <option value="Crypto">Crypto</option>
              <option value="Trading">Trading</option>
              <option value="Revenus">Revenus</option>
            </select>
            <button
              type="submit"
              className="shrink-0 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-600"
            >
              Valider
            </button>
          </div>
        </form>
      )}

      <div className="flex-1 space-y-2.5 overflow-y-auto pr-1">
        {entries.length === 0 ? (
          <p className={`py-8 text-center text-xs ${subtleText}`}>
            Aucune opération enregistrée.
          </p>
        ) : (
          entries.map((entry) => {
            const isGain = entry.amount >= 0
            return (
              <div
                key={entry.id}
                className={`group flex items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 transition ${
                  isDark
                    ? 'bg-slate-800/60 hover:bg-slate-800'
                    : 'bg-slate-50/90 hover:bg-slate-100'
                }`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                      isGain
                        ? 'bg-emerald-500/15 text-emerald-500'
                        : 'bg-rose-500/15 text-rose-500'
                    }`}
                  >
                    {isGain ? <ArrowUpRight size={16} /> : <ArrowDownRight size={16} />}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold">{entry.label}</p>
                    <p className={`text-[11px] ${subtleText}`}>
                      {entry.category} · {entry.date}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span
                    className={`text-xs font-bold tabular-nums ${
                      isGain ? 'text-emerald-500' : 'text-rose-500'
                    }`}
                  >
                    {formatEur(entry.amount, true)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPendingDelete(entry)}
                    title="Supprimer l'opération"
                    aria-label={`Supprimer ${entry.label}`}
                    className={`rounded-lg p-1.5 transition cursor-pointer ${
                      isDark
                        ? 'text-slate-500 hover:bg-rose-500/15 hover:text-rose-400'
                        : 'text-slate-400 hover:bg-rose-50 hover:text-rose-600'
                    }`}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            )
          })
        )}
      </div>

      <ConfirmDialog
        isOpen={Boolean(pendingDelete)}
        theme={theme}
        title="Supprimer cette opération ?"
        message={
          pendingDelete
            ? `L'opération « ${pendingDelete.label} » (${formatEur(pendingDelete.amount, true)}) sera définitivement supprimée de votre historique.`
            : ''
        }
        confirmLabel="Supprimer"
        onConfirm={() => {
          if (pendingDelete) {
            onDeleteEntry(pendingDelete.id)
          }
          setPendingDelete(null)
        }}
        onCancel={() => setPendingDelete(null)}
      />
    </section>
  )
}
