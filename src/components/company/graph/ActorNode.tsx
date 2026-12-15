import React from 'react'
import { Handle, Position, type NodeProps } from '@xyflow/react'
import { Building2, Home, Landmark, Pencil, User, Zap } from 'lucide-react'
import { formatEuros } from '../../../engine'
import type { ActorCategory } from '../../../types/company'
import type { ActorNodeType } from './graphHelpers'

const HANDLE_CLASS =
  '!w-2.5 !h-2.5 !bg-indigo-500 !border-2 !border-white dark:!border-slate-900 hover:!scale-125 transition-transform'

const BADGE_COLORS: Record<ActorCategory, string> = {
  holding: 'bg-amber-100 text-amber-800 border-amber-200',
  company: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  asset: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  person: 'bg-purple-100 text-purple-800 border-purple-200',
  client: 'bg-sky-100 text-sky-800 border-sky-200',
  etat: 'bg-rose-100 text-rose-800 border-rose-200',
}

export const ActorNode: React.FC<NodeProps<ActorNodeType>> = ({
  data,
  selected,
}) => {
  const {
    label,
    category,
    badge,
    amount,
    subtitle,
    tag,
    isDark,
    isActive,
    isSimulation,
    showFooter,
    onSelect,
    onEdit,
  } = data

  const ringClass =
    selected || isActive
      ? category === 'holding'
        ? 'ring-2 ring-amber-400 border-amber-300'
        : category === 'asset'
          ? 'ring-2 ring-emerald-500 border-emerald-400'
          : category === 'etat'
            ? 'ring-2 ring-rose-500 border-rose-400'
            : 'ring-2 ring-indigo-500 border-indigo-400'
      : isDark
        ? 'border-slate-700/90 hover:border-slate-600'
        : 'border-slate-200 hover:border-slate-300'

  const renderIcon = () => {
    if (category === 'holding') {
      return <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />
    }
    if (category === 'asset') {
      return <Home size={13} className="text-emerald-500 shrink-0" />
    }
    if (category === 'person') {
      return <User size={13} className="text-purple-500 shrink-0" />
    }
    if (category === 'client') {
      return <Zap size={13} className="text-sky-500 shrink-0" />
    }
    if (category === 'etat') {
      return <Landmark size={13} className="text-rose-500 shrink-0" />
    }
    return <Building2 size={13} className="text-indigo-500 shrink-0" />
  }

  return (
    <div
      onClick={onSelect}
      className={`group relative min-w-[185px] max-w-[240px] px-4 py-3 rounded-2xl border backdrop-blur-md shadow-md transition-all cursor-pointer ${ringClass} ${
        isDark
          ? 'bg-slate-900/95 text-white'
          : 'bg-white/95 text-slate-800'
      }`}
    >
      <Handle id="top" type="source" position={Position.Top} className={HANDLE_CLASS} />
      <Handle id="right" type="source" position={Position.Right} className={HANDLE_CLASS} />
      <Handle id="bottom" type="source" position={Position.Bottom} className={HANDLE_CLASS} />
      <Handle id="left" type="source" position={Position.Left} className={HANDLE_CLASS} />

      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          {renderIcon()}
          <h4 className="text-xs font-bold truncate" title={label}>
            {label}
          </h4>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {!isSimulation && onEdit && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                onEdit()
              }}
              title="Modifier ce bloc"
              className="opacity-0 group-hover:opacity-100 p-1 rounded-lg text-slate-400 hover:text-indigo-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-opacity cursor-pointer"
            >
              <Pencil size={11} />
            </button>
          )}
          <span
            className={`text-[10px] px-2 py-0.5 rounded-full font-semibold border shrink-0 ${BADGE_COLORS[category]}`}
          >
            {badge}
          </span>
        </div>
      </div>

      {typeof amount === 'number' && (
        <p
          className={`text-base font-extrabold mt-2 font-mono tracking-tight ${
            category === 'etat'
              ? 'text-rose-500'
              : category === 'client'
                ? 'text-emerald-500'
                : ''
          }`}
        >
          {category === 'client' ? `+${formatEuros(Math.abs(amount))}` : formatEuros(amount)}
        </p>
      )}

      {showFooter && (subtitle || tag) && (
        <div className="flex items-center justify-between gap-2 text-[10px] text-slate-400 border-t border-slate-100 dark:border-slate-800 pt-1.5 mt-1.5">
          <span className="truncate">{subtitle}</span>
          {tag && (
            <span className="text-indigo-500 dark:text-indigo-400 font-semibold shrink-0">
              {tag}
            </span>
          )}
        </div>
      )}
    </div>
  )
}

export const actorNodeTypes = {
  actor: ActorNode,
  schemaNode: ActorNode,
}
