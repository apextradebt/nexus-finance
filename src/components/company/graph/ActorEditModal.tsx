import React, { useState } from 'react'
import { Trash2 } from 'lucide-react'
import { ModalShell } from '../../common'

export interface ActorEditValues {
  label: string
  badge: string
  amount?: number
  subtitle?: string
}

interface ActorEditModalProps {
  isDark: boolean
  initialLabel: string
  initialBadge: string
  initialAmount?: number
  initialSubtitle?: string
  showSubtitle?: boolean
  amountLabel?: string
  onSave: (values: ActorEditValues) => void
  onDelete: () => void
  onClose: () => void
}

export const ActorEditModal: React.FC<ActorEditModalProps> = ({
  isDark,
  initialLabel,
  initialBadge,
  initialAmount,
  initialSubtitle = '',
  showSubtitle = false,
  amountLabel = 'Solde (€)',
  onSave,
  onDelete,
  onClose,
}) => {
  const [label, setLabel] = useState(initialLabel)
  const [badge, setBadge] = useState(initialBadge)
  const [amount, setAmount] = useState(
    typeof initialAmount === 'number' ? String(initialAmount) : '',
  )
  const [subtitle, setSubtitle] = useState(initialSubtitle)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!label.trim()) return
    const parsedAmount = amount !== '' ? Number(amount) : undefined
    onSave({
      label: label.trim(),
      badge: badge.trim() || initialBadge,
      amount: Number.isFinite(parsedAmount) ? parsedAmount : undefined,
      subtitle: showSubtitle ? subtitle.trim() || undefined : undefined,
    })
  }

  return (
    <ModalShell
      title="Modifier le bloc"
      isDark={isDark}
      maxWidth={showSubtitle ? 'md' : 'sm'}
      positioning="absolute"
      onClose={onClose}
      onSubmit={handleSubmit}
    >
      <div className="space-y-3">
        <div>
          <label className="block text-xs font-semibold mb-1">Nom</label>
          <input
            type="text"
            required
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold mb-1">Badge</label>
            <input
              type="text"
              value={badge}
              onChange={(e) => setBadge(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">
              {amountLabel}
            </label>
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        {showSubtitle && (
          <div>
            <label className="block text-xs font-semibold mb-1">
              Description courte
            </label>
            <input
              type="text"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        )}
      </div>

      <div className="flex items-center justify-between mt-6">
        <button
          type="button"
          onClick={onDelete}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-red-500 hover:bg-red-50 dark:hover:bg-red-950/50 cursor-pointer"
        >
          <Trash2 size={14} />
          Supprimer
        </button>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 cursor-pointer"
          >
            Annuler
          </button>
          <button
            type="submit"
            className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer"
          >
            Enregistrer
          </button>
        </div>
      </div>
    </ModalShell>
  )
}
