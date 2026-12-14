import React, { useState } from 'react'
import { Check, Sparkles, Trash2 } from 'lucide-react'
import type { EdgeCurveType, EdgeStyleType } from '../../../types/company'
import { ModalShell } from '../../common'
import {
  SCHEMA_COLOR_SWATCHES,
  SCHEMA_FLOW_PRESETS,
  type FlowEdgeData,
} from './graphHelpers'

interface SchemaEdgeModalProps {
  isDark: boolean
  isEditing: boolean
  initialConfig: FlowEdgeData
  onSave: (config: FlowEdgeData) => void
  onDelete?: () => void
  onClose: () => void
}

export const SchemaEdgeModal: React.FC<SchemaEdgeModalProps> = ({
  isDark,
  isEditing,
  initialConfig,
  onSave,
  onDelete,
  onClose,
}) => {
  const [flowType, setFlowType] = useState(initialConfig.flowType)
  const [amount, setAmount] = useState(initialConfig.amount ?? '')
  const [color, setColor] = useState(initialConfig.color)
  const [lineStyle, setLineStyle] = useState<EdgeStyleType>(initialConfig.lineStyle)
  const [curveType, setCurveType] = useState<EdgeCurveType>(initialConfig.curveType)
  const [animated, setAnimated] = useState(initialConfig.animated)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSave({
      flowType: flowType.trim() || 'Flux',
      amount: amount.trim() || undefined,
      color,
      lineStyle,
      curveType,
      animated,
    })
  }

  return (
    <ModalShell
      title={isEditing ? 'Modifier la liaison' : 'Type de liaison'}
      isDark={isDark}
      maxWidth="md"
      positioning="absolute"
      onClose={onClose}
      onSubmit={handleSubmit}
    >
      <div className="mb-4">
        <label className="block text-xs font-semibold mb-2">Type de flux</label>
        <div className="flex flex-wrap gap-1.5">
          {SCHEMA_FLOW_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => {
                setFlowType(preset.label)
                setColor(preset.color)
                setLineStyle(preset.style)
                setAnimated(preset.animated)
              }}
              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-all cursor-pointer ${
                flowType === preset.label
                  ? 'text-white border-transparent shadow-sm'
                  : 'border-slate-200 dark:border-slate-700 hover:border-slate-400'
              }`}
              style={
                flowType === preset.label ? { backgroundColor: preset.color } : undefined
              }
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 mb-4">
        <div>
          <label className="block text-xs font-semibold mb-1">Libellé</label>
          <input
            type="text"
            required
            value={flowType}
            onChange={(e) => setFlowType(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">
            Montant (optionnel)
          </label>
          <input
            type="text"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="Ex : 2 500 €/mois"
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
      </div>

      <div className="mb-4">
        <label className="block text-xs font-semibold mb-2">Couleur du trait</label>
        <div className="flex items-center gap-2 flex-wrap">
          {SCHEMA_COLOR_SWATCHES.map((swatch) => (
            <button
              key={swatch}
              type="button"
              onClick={() => setColor(swatch)}
              className="w-7 h-7 rounded-full flex items-center justify-center transition-transform hover:scale-110 cursor-pointer"
              style={{ backgroundColor: swatch }}
            >
              {color === swatch && <Check size={14} className="text-white" />}
            </button>
          ))}
          <input
            type="color"
            value={color}
            onChange={(e) => setColor(e.target.value)}
            title="Couleur personnalisée"
            className="w-7 h-7 rounded-full cursor-pointer border-0 bg-transparent"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 mb-4">
        <div>
          <label className="block text-xs font-semibold mb-1">Style du trait</label>
          <select
            value={lineStyle}
            onChange={(e) => setLineStyle(e.target.value as EdgeStyleType)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-xs"
          >
            <option value="solid" className="text-slate-900">Continu</option>
            <option value="dashed" className="text-slate-900">Tirets</option>
            <option value="dotted" className="text-slate-900">Pointillés</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Forme du lien</label>
          <select
            value={curveType}
            onChange={(e) => setCurveType(e.target.value as EdgeCurveType)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-xs"
          >
            <option value="default" className="text-slate-900">Courbe (Bézier)</option>
            <option value="smoothstep" className="text-slate-900">Angle droit</option>
            <option value="straight" className="text-slate-900">Ligne droite</option>
          </select>
        </div>
      </div>

      <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer mb-6">
        <input
          type="checkbox"
          checked={animated}
          onChange={(e) => setAnimated(e.target.checked)}
          className="rounded accent-indigo-600"
        />
        <Sparkles size={14} className="text-indigo-500" />
        Animer le sens du flux
      </label>

      <div className="flex items-center justify-between">
        {isEditing && onDelete ? (
          <button
            type="button"
            onClick={onDelete}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-red-500 hover:bg-red-50 dark:hover:bg-red-950/50 cursor-pointer"
          >
            <Trash2 size={14} />
            Supprimer
          </button>
        ) : (
          <span />
        )}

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
            Valider
          </button>
        </div>
      </div>
    </ModalShell>
  )
}
