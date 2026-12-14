import React from 'react'
import { Building2, Check, Plus, X } from 'lucide-react'
import type { CompanyEntity } from '../../types/company'

interface UserCompaniesSectionProps {
  companies: CompanyEntity[]
  selectedCompanies: string[]
  extraCompanies: string[]
  customCompany: string
  isDark: boolean
  inputCls: string
  onToggleCompany: (idOrName: string) => void
  onCustomCompanyChange: (value: string) => void
  onAddCustomCompany: () => void
}

export const UserCompaniesSection: React.FC<UserCompaniesSectionProps> = ({
  companies,
  selectedCompanies,
  extraCompanies,
  customCompany,
  isDark,
  inputCls,
  onToggleCompany,
  onCustomCompanyChange,
  onAddCustomCompany,
}) => {
  return (
    <div>
      <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold">
        <Building2 size={13} className="text-indigo-500" />
        Entreprises rattachées ({selectedCompanies.length})
      </label>

      {companies.length > 0 && (
        <div className="mb-2.5 flex flex-wrap gap-1.5">
          {companies.map((company) => {
            const selected = selectedCompanies.includes(company.id)
            return (
              <button
                key={company.id}
                type="button"
                onClick={() => onToggleCompany(company.id)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition cursor-pointer ${
                  selected
                    ? 'border-indigo-500 bg-indigo-600 text-white'
                    : isDark
                      ? 'border-slate-700 bg-slate-800/80 text-slate-300 hover:border-slate-600'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300'
                }`}
              >
                {selected && <Check size={12} />}
                <span>{company.name}</span>
                <span className="opacity-70 text-[10px]">({company.type})</span>
              </button>
            )
          })}
        </div>
      )}

      {extraCompanies.length > 0 && (
        <div className="mb-2.5 flex flex-wrap gap-1.5">
          {extraCompanies.map((name, idx) => (
            <span
              key={`${name}-${idx}`}
              className="inline-flex items-center gap-1 rounded-full border border-indigo-500/40 bg-indigo-500/15 px-2.5 py-1 text-xs font-medium text-indigo-500"
            >
              {name}
              <button
                type="button"
                onClick={() => onToggleCompany(name)}
                className="ml-0.5 hover:text-rose-500 cursor-pointer"
              >
                <X size={11} />
              </button>
            </span>
          ))}
        </div>
      )}

      <div className="flex gap-2">
        <input
          type="text"
          value={customCompany}
          onChange={(e) => onCustomCompanyChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              onAddCustomCompany()
            }
          }}
          placeholder="Ajouter une autre entreprise (optionnel)..."
          className={inputCls}
        />
        <button
          type="button"
          onClick={onAddCustomCompany}
          className={`inline-flex shrink-0 items-center gap-1 rounded-xl border px-3 py-2 text-xs font-medium transition cursor-pointer ${
            isDark
              ? 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
              : 'border-slate-200 bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          <Plus size={13} />
          Ajouter
        </button>
      </div>
    </div>
  )
}
