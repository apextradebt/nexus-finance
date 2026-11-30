import type React from 'react'
import { useState } from 'react'
import { Building2, ChevronDown, ChevronUp } from 'lucide-react'
import type { InvoiceIssuer } from '../../../types/invoice'

interface InvoiceIssuerSectionProps {
  isDark: boolean
  issuer: InvoiceIssuer
  onChange: React.Dispatch<React.SetStateAction<InvoiceIssuer>>
  inputClass: string
  labelClass: string
}

export function InvoiceIssuerSection({
  isDark,
  issuer,
  onChange,
  inputClass,
  labelClass,
}: InvoiceIssuerSectionProps) {
  const [open, setOpen] = useState(false)

  return (
    <div
      className={`rounded-2xl border ${
        isDark
          ? 'border-slate-800 bg-slate-800/30'
          : 'border-slate-200/80 bg-slate-50/50'
      }`}
    >
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="w-full flex items-center justify-between px-4 py-2.5 text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer"
      >
        <span className="inline-flex items-center gap-2">
          <Building2 size={14} className="text-indigo-500" />
          Mentions société émettrice ({issuer.name})
        </span>
        {open ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
      </button>

      {open && (
        <div className="px-4 pb-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className={labelClass}>Raison sociale</label>
            <input
              type="text"
              value={issuer.name}
              onChange={(e) => onChange((p) => ({ ...p, name: e.target.value }))}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Forme juridique</label>
            <input
              type="text"
              value={issuer.legalForm}
              onChange={(e) =>
                onChange((p) => ({ ...p, legalForm: e.target.value }))
              }
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Capital (€)</label>
            <input
              type="text"
              value={issuer.capital}
              onChange={(e) =>
                onChange((p) => ({ ...p, capital: e.target.value }))
              }
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>SIREN</label>
            <input
              type="text"
              value={issuer.siren}
              onChange={(e) => onChange((p) => ({ ...p, siren: e.target.value }))}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>TVA intracom.</label>
            <input
              type="text"
              value={issuer.tvaIntracom}
              onChange={(e) =>
                onChange((p) => ({ ...p, tvaIntracom: e.target.value }))
              }
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>RCS</label>
            <input
              type="text"
              value={issuer.rcs}
              onChange={(e) => onChange((p) => ({ ...p, rcs: e.target.value }))}
              className={inputClass}
            />
          </div>
          <div className="sm:col-span-2">
            <label className={labelClass}>Adresse complète</label>
            <input
              type="text"
              value={issuer.address}
              onChange={(e) =>
                onChange((p) => ({ ...p, address: e.target.value }))
              }
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>IBAN</label>
            <input
              type="text"
              value={issuer.iban}
              onChange={(e) => onChange((p) => ({ ...p, iban: e.target.value }))}
              className={inputClass}
            />
          </div>
        </div>
      )}
    </div>
  )
}
