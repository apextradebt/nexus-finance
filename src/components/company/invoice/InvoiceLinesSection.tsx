import { Plus, Trash2 } from 'lucide-react'
import type { InvoiceLine, InvoiceTotals, VatRate } from '../../../types/invoice'

const VAT_RATES: VatRate[] = [20, 10, 5.5, 2.1, 0]

function fmtCurrency(val: number): string {
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(val)
}

interface InvoiceLinesSectionProps {
  isDark: boolean
  lines: InvoiceLine[]
  totals: InvoiceTotals
  notes: string
  tvaDebits: boolean
  inputClass: string
  labelClass: string
  onAddLine: () => void
  onRemoveLine: (id: string) => void
  onUpdateLine: <K extends keyof InvoiceLine>(
    id: string,
    key: K,
    value: InvoiceLine[K]
  ) => void
  onNotesChange: (value: string) => void
  onTvaDebitsChange: (checked: boolean) => void
}

export function InvoiceLinesSection({
  isDark,
  lines,
  totals,
  notes,
  tvaDebits,
  inputClass,
  labelClass,
  onAddLine,
  onRemoveLine,
  onUpdateLine,
  onNotesChange,
  onTvaDebitsChange,
}: InvoiceLinesSectionProps) {
  return (
    <>
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
            2. Lignes de la facture
          </span>
          <button
            type="button"
            onClick={onAddLine}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold bg-indigo-500/15 text-indigo-500 hover:bg-indigo-500 hover:text-white transition cursor-pointer"
          >
            <Plus size={13} />
            Ajouter une ligne
          </button>
        </div>

        <div className="space-y-2">
          {lines.map((line) => {
            const lineHT =
              (Number(line.quantity) || 0) * (Number(line.unitPriceHT) || 0)
            return (
              <div
                key={line.id}
                className={`grid grid-cols-12 gap-2 items-center p-2.5 rounded-2xl border ${
                  isDark
                    ? 'bg-slate-800/50 border-slate-700/60'
                    : 'bg-slate-50/70 border-slate-200/70'
                }`}
              >
                <div className="col-span-12 sm:col-span-5">
                  <input
                    type="text"
                    placeholder="Désignation de la prestation ou produit"
                    value={line.description}
                    onChange={(e) =>
                      onUpdateLine(line.id, 'description', e.target.value)
                    }
                    className={inputClass}
                  />
                </div>
                <div className="col-span-3 sm:col-span-2">
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    placeholder="Qté"
                    aria-label="Quantité"
                    value={line.quantity}
                    onChange={(e) =>
                      onUpdateLine(
                        line.id,
                        'quantity',
                        Number(e.target.value) || 0
                      )
                    }
                    className={`${inputClass} text-right font-mono`}
                  />
                </div>
                <div className="col-span-4 sm:col-span-2">
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    placeholder="PU HT €"
                    aria-label="Prix unitaire HT"
                    value={line.unitPriceHT}
                    onChange={(e) =>
                      onUpdateLine(
                        line.id,
                        'unitPriceHT',
                        Number(e.target.value) || 0
                      )
                    }
                    className={`${inputClass} text-right font-mono`}
                  />
                </div>
                <div className="col-span-3 sm:col-span-2">
                  <select
                    aria-label="TVA"
                    value={line.tvaRate}
                    onChange={(e) =>
                      onUpdateLine(
                        line.id,
                        'tvaRate',
                        Number(e.target.value) as VatRate
                      )
                    }
                    className={inputClass}
                  >
                    {VAT_RATES.map((rate) => (
                      <option key={rate} value={rate}>
                        TVA {String(rate).replace('.', ',')} %
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-span-2 sm:col-span-1 flex items-center justify-end gap-1">
                  <span className="hidden lg:inline text-[11px] font-mono font-semibold">
                    {Math.round(lineHT)}€
                  </span>
                  <button
                    type="button"
                    onClick={() => onRemoveLine(line.id)}
                    disabled={lines.length === 1}
                    title="Retirer la ligne"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 disabled:opacity-30 cursor-pointer"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Totals + Notes */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
        <div className="space-y-2">
          <label className={labelClass}>Notes / conditions de règlement</label>
          <textarea
            rows={3}
            value={notes}
            onChange={(e) => onNotesChange(e.target.value)}
            placeholder="Ex : Paiement par virement bancaire sous 30 jours..."
            className={inputClass}
          />
          <label className="inline-flex items-center gap-2 text-xs text-slate-500 cursor-pointer">
            <input
              type="checkbox"
              checked={tvaDebits}
              onChange={(e) => onTvaDebitsChange(e.target.checked)}
              className="rounded accent-indigo-600"
            />
            <span>TVA acquittée sur les débits</span>
          </label>
        </div>

        <div
          className={`p-4 rounded-2xl border space-y-2 text-xs ${
            isDark
              ? 'bg-slate-800/70 border-slate-700'
              : 'bg-slate-50 border-slate-200'
          }`}
        >
          <div className="flex justify-between">
            <span className="text-slate-400">Total HT</span>
            <span className="font-mono font-semibold">
              {fmtCurrency(totals.totalHT)}
            </span>
          </div>
          {totals.vatBreakdown.map((v) => (
            <div
              key={v.rate}
              className="flex justify-between text-[11px] text-slate-400"
            >
              <span>TVA {String(v.rate).replace('.', ',')} %</span>
              <span className="font-mono">{fmtCurrency(v.tva)}</span>
            </div>
          ))}
          <div className="pt-2 border-t border-slate-200 dark:border-slate-700 flex justify-between items-center">
            <span className="font-bold text-sm">Total TTC</span>
            <span className="font-mono font-extrabold text-base text-indigo-500">
              {fmtCurrency(totals.totalTTC)}
            </span>
          </div>
        </div>
      </div>
    </>
  )
}
