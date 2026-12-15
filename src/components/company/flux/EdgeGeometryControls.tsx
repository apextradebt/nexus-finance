import React from 'react'
import type { EdgeCurveType } from '../../../types/company'
import { SegmentedToggle, type SegmentedOption } from '../../common'

const CURVE_OPTIONS: readonly SegmentedOption<EdgeCurveType>[] = [
  { value: 'default', label: 'Courbe' },
  { value: 'smoothstep', label: 'Coude' },
  { value: 'straight', label: 'Droite' },
]

const HANDLE_OPTIONS = [
  { value: '', label: 'Auto' },
  { value: 'top', label: 'Haut' },
  { value: 'right', label: 'Droite' },
  { value: 'bottom', label: 'Bas' },
  { value: 'left', label: 'Gauche' },
] as const

interface EdgeGeometryControlsProps {
  isDark: boolean
  curveType: EdgeCurveType
  sourceHandle?: string
  targetHandle?: string
  onChangeCurveType: (curveType: EdgeCurveType) => void
  onChangeSourceHandle: (handle: string | undefined) => void
  onChangeTargetHandle: (handle: string | undefined) => void
}

export const EdgeGeometryControls: React.FC<EdgeGeometryControlsProps> = ({
  isDark,
  curveType,
  sourceHandle,
  targetHandle,
  onChangeCurveType,
  onChangeSourceHandle,
  onChangeTargetHandle,
}) => {
  const selectClass = `w-full px-2.5 py-1.5 rounded-xl border text-xs font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
    isDark
      ? 'bg-slate-800 border-slate-700 text-white'
      : 'bg-slate-50 border-slate-200 text-slate-900'
  }`

  return (
    <div className="space-y-2.5">
      <div>
        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
          Forme de la flèche
        </label>
        <SegmentedToggle
          options={CURVE_OPTIONS}
          value={curveType}
          onChange={onChangeCurveType}
          isDark={isDark}
          size="xs"
        />
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="block text-[10px] font-semibold text-slate-400 mb-1">
            Ancrage départ
          </label>
          <select
            value={sourceHandle ?? ''}
            onChange={(e) => onChangeSourceHandle(e.target.value || undefined)}
            className={selectClass}
          >
            {HANDLE_OPTIONS.map((opt) => (
              <option key={opt.value || 'auto'} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[10px] font-semibold text-slate-400 mb-1">
            Ancrage arrivée
          </label>
          <select
            value={targetHandle ?? ''}
            onChange={(e) => onChangeTargetHandle(e.target.value || undefined)}
            className={selectClass}
          >
            {HANDLE_OPTIONS.map((opt) => (
              <option key={opt.value || 'auto'} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  )
}
