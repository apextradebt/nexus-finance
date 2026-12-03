import React, { useState } from 'react'
import { X, Plus, Trash2, Calendar, Link2, Euro, Milestone, ExternalLink } from 'lucide-react'
import type {
  DependencyType,
  GanttComputedTask,
  GanttDependency,
  GanttTaskMeta,
  WorkMode,
} from './ganttEngine'

interface GanttTaskModalProps {
  item: GanttComputedTask
  allItems: GanttComputedTask[]
  theme: 'light' | 'dark'
  onClose: () => void
  onSave: (taskId: string, updatedMeta: Partial<GanttTaskMeta>) => void
  onOpenRoadmapDrawer: () => void
}

export const GanttTaskModal: React.FC<GanttTaskModalProps> = ({
  item,
  allItems,
  theme,
  onClose,
  onSave,
  onOpenRoadmapDrawer,
}) => {
  const isDark = theme === 'dark'

  const [code, setCode] = useState(item.code)
  const [startDate, setStartDate] = useState(item.startDate)
  const [durationDays, setDurationDays] = useState(String(item.durationDays))
  const [isMilestone, setIsMilestone] = useState(item.isMilestone)
  const [parentId, setParentId] = useState<string>(item.parentId ?? '')
  const [progress, setProgress] = useState(String(item.progress))
  const [workMode, setWorkMode] = useState<WorkMode>(item.workMode)
  const [costInternalHT, setCostInternalHT] = useState(String(item.costInternalHT))
  const [costBilledHT, setCostBilledHT] = useState(String(item.costBilledHT))
  const [dependencies, setDependencies] = useState<GanttDependency[]>(
    item.dependencies
  )

  const [newPredId, setNewPredId] = useState('')
  const [newDepType, setNewDepType] = useState<DependencyType>('FS')
  const [newDepLag, setNewDepLag] = useState('0')

  const eligibleParents = allItems.filter(
    (other) => other.id !== item.id && other.parentId !== item.id && !other.isMilestone
  )
  const eligiblePredecessors = allItems.filter(
    (other) =>
      other.id !== item.id &&
      !dependencies.some((d) => d.predecessorId === other.id)
  )

  const handleAddDependency = () => {
    if (!newPredId) return
    setDependencies((prev) => [
      ...prev,
      {
        predecessorId: newPredId,
        type: newDepType,
        lagDays: Number(newDepLag) || 0,
      },
    ])
    setNewPredId('')
    setNewDepLag('0')
  }

  const handleRemoveDependency = (predecessorId: string) => {
    setDependencies((prev) => prev.filter((d) => d.predecessorId !== predecessorId))
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const parsedDuration = isMilestone ? 0 : Math.max(1, Number(durationDays) || 1)
    const parsedProgress = Math.max(0, Math.min(100, Number(progress) || 0))
    const parsedInternal = isMilestone ? 0 : Math.max(0, Number(costInternalHT) || 0)
    const parsedBilled = isMilestone ? 0 : Math.max(0, Number(costBilledHT) || 0)

    onSave(item.id, {
      code: code.trim() || item.code,
      startDate,
      durationDays: parsedDuration,
      isMilestone,
      parentId: parentId || null,
      progress: parsedProgress,
      workMode,
      costInternalHT: parsedInternal,
      costBilledHT: parsedBilled,
      dependencies,
    })
    onClose()
  }

  const inputClass = `w-full px-3 py-2 rounded-xl text-xs border focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
    isDark
      ? 'bg-slate-800 border-slate-700 text-white'
      : 'bg-slate-50 border-slate-200 text-slate-900'
  }`

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
      <div
        className={`w-full max-w-lg rounded-3xl p-6 shadow-2xl border max-h-[90vh] overflow-y-auto custom-scrollbar ${
          isDark
            ? 'bg-slate-900 border-slate-700 text-slate-100'
            : 'bg-white border-slate-200 text-slate-800'
        }`}
      >
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="min-w-0 pr-3">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Paramètres Gantt de la tâche
            </p>
            <h3 className="text-sm font-bold truncate">
              {item.code} {item.title}
            </h3>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                onClose()
                onOpenRoadmapDrawer()
              }}
              title="Ouvrir la fiche Nextcloud complète (titre, responsable, tags)"
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-medium border cursor-pointer ${
                isDark
                  ? 'border-slate-700 text-slate-300 hover:bg-slate-800'
                  : 'border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <ExternalLink size={12} />
              Fiche Deck
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="pt-4 space-y-4">
          {/* Code + Jalon */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-400 uppercase mb-1">
                Code WBS
              </label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="1.2"
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-400 uppercase mb-1">
                Mode de planification
              </label>
              <select
                value={workMode}
                onChange={(e) => setWorkMode(e.target.value as WorkMode)}
                className={inputClass}
              >
                <option value="Travail fixe">Travail fixe</option>
                <option value="Durée fixe">Durée fixe</option>
                <option value="Unités fixes">Unités fixes</option>
              </select>
            </div>
          </div>

          {/* Dates & Durée */}
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="flex items-center gap-1 text-[11px] font-semibold text-slate-400 uppercase mb-1">
                <Calendar size={11} />
                Début
              </label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-400 uppercase mb-1">
                Durée (jours)
              </label>
              <input
                type="number"
                min={isMilestone ? 0 : 1}
                max={365}
                disabled={isMilestone || item.isSummary}
                value={isMilestone ? '0' : durationDays}
                onChange={(e) => setDurationDays(e.target.value)}
                className={`${inputClass} disabled:opacity-50`}
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-400 uppercase mb-1">
                Avancement (%)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                disabled={item.isSummary}
                value={progress}
                onChange={(e) => setProgress(e.target.value)}
                className={`${inputClass} disabled:opacity-50`}
              />
            </div>
          </div>

          {/* Hiérarchie & Jalon */}
          <div className="grid grid-cols-2 gap-3 items-end">
            <div>
              <label className="block text-[11px] font-semibold text-slate-400 uppercase mb-1">
                Tâche parente (sous-tâche de)
              </label>
              <select
                value={parentId}
                onChange={(e) => setParentId(e.target.value)}
                disabled={item.isSummary}
                className={`${inputClass} disabled:opacity-50`}
              >
                <option value="">Aucune (tâche principale)</option>
                {eligibleParents.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code} {p.title}
                  </option>
                ))}
              </select>
            </div>
            <label className="flex items-center gap-2 py-2 px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={isMilestone}
                disabled={item.isSummary}
                onChange={(e) => setIsMilestone(e.target.checked)}
                className="rounded accent-rose-600"
              />
              <Milestone size={14} className="text-rose-500" />
              <span>Jalon (0 jour)</span>
            </label>
          </div>

          {/* Coûts HT */}
          {!item.isSummary && !isMilestone && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="flex items-center gap-1 text-[11px] font-semibold text-slate-400 uppercase mb-1">
                  <Euro size={11} />
                  Coût interne HT (€)
                </label>
                <input
                  type="number"
                  min={0}
                  step={50}
                  value={costInternalHT}
                  onChange={(e) => setCostInternalHT(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="flex items-center gap-1 text-[11px] font-semibold text-slate-400 uppercase mb-1">
                  <Euro size={11} />
                  Montant facturé HT (€)
                </label>
                <input
                  type="number"
                  min={0}
                  step={50}
                  value={costBilledHT}
                  onChange={(e) => setCostBilledHT(e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>
          )}

          {/* Dépendances */}
          <div className="pt-1">
            <label className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-400 uppercase mb-2">
              <Link2 size={12} />
              Dépendances (Prédécesseurs)
            </label>

            {dependencies.length > 0 && (
              <div className="space-y-1.5 mb-2.5">
                {dependencies.map((dep) => {
                  const pred = allItems.find((x) => x.id === dep.predecessorId)
                  return (
                    <div
                      key={dep.predecessorId}
                      className={`flex items-center justify-between px-3 py-1.5 rounded-xl border text-xs ${
                        isDark
                          ? 'bg-slate-800/70 border-slate-700'
                          : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <span>
                        <strong className="text-indigo-500">{dep.type}</strong>{' '}
                        {pred ? `${pred.code} ${pred.title}` : dep.predecessorId}{' '}
                        <span className="text-slate-400">
                          ({dep.lagDays >= 0 ? `+${dep.lagDays}` : dep.lagDays} j)
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveDependency(dep.predecessorId)}
                        className="p-1 text-slate-400 hover:text-rose-500 cursor-pointer"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  )
                })}
              </div>
            )}

            {eligiblePredecessors.length > 0 && (
              <div className="flex items-center gap-2">
                <select
                  value={newPredId}
                  onChange={(e) => setNewPredId(e.target.value)}
                  className={`${inputClass} flex-1`}
                >
                  <option value="">Ajouter un prédécesseur...</option>
                  {eligiblePredecessors.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.code} {p.title}
                    </option>
                  ))}
                </select>
                <select
                  value={newDepType}
                  onChange={(e) => setNewDepType(e.target.value as DependencyType)}
                  className={`${inputClass} !w-20`}
                >
                  <option value="FS">FS</option>
                  <option value="SS">SS</option>
                  <option value="FF">FF</option>
                </select>
                <input
                  type="number"
                  value={newDepLag}
                  onChange={(e) => setNewDepLag(e.target.value)}
                  title="Décalage en jours"
                  className={`${inputClass} !w-16`}
                />
                <button
                  type="button"
                  onClick={handleAddDependency}
                  disabled={!newPredId}
                  className="p-2 rounded-xl bg-indigo-600 text-white hover:bg-indigo-500 disabled:opacity-40 cursor-pointer"
                  title="Ajouter cette dépendance"
                >
                  <Plus size={14} />
                </button>
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-medium text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-full text-xs font-semibold bg-[#111827] text-white hover:bg-black shadow-md cursor-pointer"
            >
              Enregistrer
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
