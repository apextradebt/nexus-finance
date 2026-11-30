import { Filter, Search } from 'lucide-react'
import type { EntityType } from '../../../types/company'
import { ALL_ENTITY_TYPES, type RuleStatus } from '../../../data/fiscalRulesCatalog'

interface RuleFiltersBarProps {
  isDark: boolean
  activeEntityType: EntityType
  searchQuery: string
  selectedEntityType: EntityType | 'ALL'
  selectedActivity: string
  statusFilter: RuleStatus | 'ALL'
  availableActivities: string[]
  onSearchChange: (val: string) => void
  onEntityTypeChange: (type: EntityType | 'ALL') => void
  onActivityChange: (act: string) => void
  onStatusChange: (status: RuleStatus | 'ALL') => void
}

export function RuleFiltersBar({
  isDark,
  activeEntityType,
  searchQuery,
  selectedEntityType,
  selectedActivity,
  statusFilter,
  availableActivities,
  onSearchChange,
  onEntityTypeChange,
  onActivityChange,
  onStatusChange,
}: RuleFiltersBarProps) {
  const selectClass = `px-3 py-2 rounded-2xl text-xs border focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
    isDark
      ? 'bg-slate-800 border-slate-700 text-white'
      : 'bg-slate-50 border-slate-200 text-slate-800'
  }`

  return (
    <div className="py-4 space-y-3">
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
        <div className="relative flex-1 max-w-md">
          <Search size={15} className="absolute left-3.5 top-2.5 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Rechercher une règle (PFU, IS, SCI, IK, TVA...)"
            className={`w-full pl-9 pr-4 py-2 rounded-2xl text-xs border focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
              isDark
                ? 'bg-slate-800 border-slate-700 text-white'
                : 'bg-slate-50 border-slate-200 text-slate-800'
            }`}
          />
        </div>

        <div className="flex items-center gap-2">
          <Filter size={13} className="text-slate-400 shrink-0" />
          <select
            aria-label="Filtrer par activité"
            value={selectedActivity}
            onChange={(e) => onActivityChange(e.target.value)}
            className={selectClass}
          >
            {availableActivities.map((act) => (
              <option key={act} value={act}>
                Activité : {act}
              </option>
            ))}
          </select>

          <select
            aria-label="Filtrer par statut"
            value={statusFilter}
            onChange={(e) => onStatusChange(e.target.value as RuleStatus | 'ALL')}
            className={selectClass}
          >
            <option value="ALL">Tous statuts</option>
            <option value="ok">Légal</option>
            <option value="cond">Sous conditions</option>
            <option value="no">Interdit</option>
            <option value="later">Plus tard</option>
          </select>
        </div>
      </div>

      {/* Entity Type Pills */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => onEntityTypeChange('ALL')}
          className={`px-3 py-1 rounded-full text-[11px] font-semibold transition cursor-pointer ${
            selectedEntityType === 'ALL'
              ? 'bg-[#111827] text-white dark:bg-white dark:text-slate-900'
              : isDark
                ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
          }`}
        >
          Toutes structures
        </button>
        {ALL_ENTITY_TYPES.map((type) => (
          <button
            key={type}
            type="button"
            onClick={() => onEntityTypeChange(type)}
            className={`px-3 py-1 rounded-full text-[11px] font-semibold transition cursor-pointer ${
              selectedEntityType === type
                ? 'bg-indigo-600 text-white shadow-xs'
                : isDark
                  ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {type}
            {type === activeEntityType ? ' •' : ''}
          </button>
        ))}
      </div>
    </div>
  )
}
