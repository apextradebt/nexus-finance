import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Trash2, Calendar, User, Tag as TagIcon, Plus, Check, Pipette } from 'lucide-react'
import type { Task, TimelineColumnId, Tag, TeamMember, PastelColor } from '../../types/roadmap'
import { toIsoDateString } from '../../services/roadmapApi'
import { getPastelTagStyles, getTagCustomStyles } from '../../utils/tagStyles'

interface TaskDrawerProps {
  task: Task | null
  isOpen: boolean
  onClose: () => void
  onSave: (updatedTask: Task) => Promise<void> | void
  onDelete: (taskId: string) => Promise<void> | void
  availableTags: Tag[]
  onCreateTag: (name: string, color: PastelColor) => Promise<Tag | null>
  onAssignTag?: (taskId: string, tagId: string) => Promise<void>
  onRemoveTag?: (taskId: string, tagId: string) => Promise<void>
  teamMembers: TeamMember[]
  theme?: 'light' | 'dark'
}

const PASTEL_COLORS: { id: PastelColor; name: string; hex: string }[] = [
  { id: 'mint', name: 'Menthe', hex: '#6EE7B7' },
  { id: 'lavender', name: 'Lavande', hex: '#A5B4FC' },
  { id: 'peach', name: 'Pêche', hex: '#FCA5A5' },
  { id: 'amber', name: 'Ambre', hex: '#FCD34D' },
  { id: 'sky', name: 'Bleu ciel', hex: '#7DD3FC' }
]

const isValidHex = (hex: string) => /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/.test(hex)

const getValidHex = (color: string): string => {
  const preset = PASTEL_COLORS.find((c) => c.id === color)
  if (preset) return preset.hex
  if (/^#([0-9A-Fa-f]{6})$/.test(color)) return color
  if (/^#([0-9A-Fa-f]{3})$/.test(color)) {
    const r = color[1]
    const g = color[2]
    const b = color[3]
    return `#${r}${r}${g}${g}${b}${b}`
  }
  return '#A5B4FC'
}

const COLUMNS: { id: TimelineColumnId; label: string }[] = [
  { id: 'unplanned', label: 'À planifier' },
  { id: 'this_week', label: 'Cette semaine' },
  { id: 'next_week', label: 'Semaine prochaine' },
  { id: 'this_month', label: 'Ce mois-ci' },
  { id: 'done', label: 'Terminé' }
]

export const TaskDrawer: React.FC<TaskDrawerProps> = ({
  task,
  isOpen,
  onClose,
  onSave,
  onDelete,
  availableTags,
  onCreateTag,
  onAssignTag,
  onRemoveTag,
  teamMembers,
  theme = 'light'
}) => {
  const [currentTaskId, setCurrentTaskId] = useState(task?.id)
  const [title, setTitle] = useState(task?.title || '')
  const [description, setDescription] = useState(task?.description || '')
  const [columnId, setColumnId] = useState<TimelineColumnId>(task?.columnId || 'unplanned')
  const [dueDate, setDueDate] = useState(task?.dueDate || '')
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>(task?.tagIds || [])
  const [selectedAssigneeIds, setSelectedAssigneeIds] = useState<string[]>(task?.assigneeIds || [])

  // Mini-form create tag state
  const [isCreatingTag, setIsCreatingTag] = useState(false)
  const [newTagName, setNewTagName] = useState('')
  const [newTagColor, setNewTagColor] = useState<PastelColor>('lavender')
  const [isSaving, setIsSaving] = useState(false)

  const isCustomColor = !PASTEL_COLORS.some((c) => c.id === newTagColor)
  const currentHex = getValidHex(newTagColor)

  const isDark = theme === 'dark'

  if (task && currentTaskId !== task.id) {
    setCurrentTaskId(task.id)
    setTitle(task.title)
    setDescription(task.description || '')
    setColumnId(task.columnId)
    setDueDate(task.dueDate || '')
    setSelectedTagIds(task.tagIds || [])
    setSelectedAssigneeIds(task.assigneeIds || [])
  }

  if (!isOpen || !task) return null

  const handleSave = async () => {
    if (!title.trim() || isSaving) return
    setIsSaving(true)
    const updated: Task = {
      ...task,
      title: title.trim(),
      description: description.trim(),
      columnId,
      dueDate,
      dueDateIso: toIsoDateString(dueDate) ?? null,
      tagIds: selectedTagIds,
      assigneeIds: selectedAssigneeIds
    }
    await onSave(updated)
    setIsSaving(false)
    onClose()
  }

  const toggleTag = async (tagId: string) => {
    const isCurrentlySelected = selectedTagIds.includes(tagId)
    setSelectedTagIds((prev) =>
      isCurrentlySelected ? prev.filter((id) => id !== tagId) : [...prev, tagId]
    )

    if (isCurrentlySelected) {
      await onRemoveTag?.(task.id, tagId)
    } else {
      await onAssignTag?.(task.id, tagId)
    }
  }

  const toggleAssignee = (memberId: string) => {
    setSelectedAssigneeIds((prev) =>
      prev.includes(memberId) ? prev.filter((id) => id !== memberId) : [...prev, memberId]
    )
  }

  const handleCreateNewTag = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newTagName.trim()) return

    let resolvedColor = newTagColor
    if (resolvedColor.startsWith('#') && !isValidHex(resolvedColor)) {
      resolvedColor = 'lavender'
    }

    const created = await onCreateTag(newTagName.trim(), resolvedColor)
    if (created) {
      setSelectedTagIds((prev) =>
        prev.includes(created.id) ? prev : [...prev, created.id]
      )
      await onAssignTag?.(task.id, created.id)
      setNewTagName('')
      setNewTagColor('lavender')
      setIsCreatingTag(false)
    }
  }

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 overflow-hidden flex justify-end">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-black/40 backdrop-blur-xs transition-opacity"
        />

        {/* Slide-over Drawer */}
        <motion.div
          initial={{ x: '100%' }}
          animate={{ x: 0 }}
          exit={{ x: '100%' }}
          transition={{ type: 'spring', damping: 28, stiffness: 280 }}
          className={`relative w-full max-w-lg h-full flex flex-col shadow-2xl p-6 sm:p-8 overflow-y-auto border-l rounded-l-[36px] backdrop-blur-xl ${isDark
            ? 'bg-slate-900/95 border-slate-700/70 text-slate-100 shadow-[0_0_60px_rgba(0,0,0,0.8)]'
            : 'bg-white/95 border-slate-200 text-slate-800 shadow-[0_0_60px_rgba(0,0,0,0.15)]'
            }`}
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Modifier la tâche
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onDelete(task.id)}
                title="Supprimer la tâche"
                className="p-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-full transition-colors cursor-pointer"
              >
                <Trash2 size={16} />
              </button>
              <button
                type="button"
                onClick={onClose}
                className="p-2 text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {/* Form Content */}
          <div className="flex-1 py-6 space-y-6">
            {/* Title */}
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                Titre
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Nom de la tâche"
                className={`w-full px-4 py-2.5 rounded-2xl text-sm font-semibold border focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all ${isDark
                  ? 'bg-slate-800 border-slate-700 text-white'
                  : 'bg-slate-50 border-slate-200 text-slate-900'
                  }`}
              />
            </div>

            {/* Column & Due Date */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                  Timeline
                </label>
                <select
                  value={columnId}
                  onChange={(e) => setColumnId(e.target.value as TimelineColumnId)}
                  className={`w-full px-3 py-2.5 rounded-2xl text-xs font-medium border focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer ${isDark
                    ? 'bg-slate-800 border-slate-700 text-white'
                    : 'bg-slate-50 border-slate-200 text-slate-800'
                    }`}
                >
                  {COLUMNS.map((col) => (
                    <option key={col.id} value={col.id}>
                      {col.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                  Échéance
                </label>
                <div className="relative">
                  <Calendar size={14} className="absolute left-3 top-3 text-slate-400" />
                  <input
                    type="text"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    placeholder="Ex: 28 Nov"
                    className={`w-full pl-9 pr-3 py-2.5 rounded-2xl text-xs font-medium border focus:outline-none focus:ring-2 focus:ring-indigo-500 ${isDark
                      ? 'bg-slate-800 border-slate-700 text-white'
                      : 'bg-slate-50 border-slate-200 text-slate-800'
                      }`}
                  />
                </div>
              </div>
            </div>

            {/* Description */}
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                Description détaillée
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={4}
                placeholder="Ajouter des notes, spécifications ou critères d'acceptation..."
                className={`w-full p-3 rounded-2xl text-xs leading-relaxed border focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none ${isDark
                  ? 'bg-slate-800 border-slate-700 text-white'
                  : 'bg-slate-50 border-slate-200 text-slate-800'
                  }`}
              />
            </div>

            {/* Tags & Tag Creator */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                  <TagIcon size={13} />
                  Tags Pastel
                </label>
                <button
                  type="button"
                  onClick={() => setIsCreatingTag(!isCreatingTag)}
                  className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <Plus size={13} />
                  <span>Nouveau tag</span>
                </button>
              </div>

              {/* Tag pills list */}
              <div className="flex flex-wrap gap-2">
                {availableTags.map((tag) => {
                  const isSelected = selectedTagIds.includes(tag.id)
                  const customStyles = getTagCustomStyles(tag.color, isDark)
                  return (
                    <button
                      key={tag.id}
                      type="button"
                      onClick={() => void toggleTag(tag.id)}
                      style={customStyles}
                      className={`px-3 py-1 rounded-full text-xs font-medium border transition-all cursor-pointer flex items-center gap-1.5 ${getPastelTagStyles(
                        tag.color,
                        isDark
                      )} ${isSelected
                        ? 'ring-2 ring-indigo-500 shadow-sm font-semibold'
                        : 'opacity-60 hover:opacity-100'
                        }`}
                    >
                      {tag.name}
                      {isSelected && <Check size={11} />}
                    </button>
                  )
                })}
              </div>

              {/* Mini-form: create tag */}
              {isCreatingTag && (
                <form
                  onSubmit={(e) => void handleCreateNewTag(e)}
                  className={`mt-3 p-3.5 rounded-2xl border space-y-3 ${isDark ? 'bg-slate-800/80 border-slate-700' : 'bg-slate-50 border-slate-200'
                    }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Créer un nouveau tag pastel
                    </span>
                    {/* Live Preview */}
                    <span
                      style={getTagCustomStyles(newTagColor, isDark)}
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium border transition-all ${!newTagColor.startsWith('#') ? getPastelTagStyles(newTagColor, isDark) : ''
                        }`}
                    >
                      {newTagName.trim() || 'Aperçu'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={newTagName}
                      onChange={(e) => setNewTagName(e.target.value)}
                      placeholder="Nom du tag..."
                      className={`flex-1 px-3 py-1.5 text-xs rounded-xl border focus:outline-none focus:ring-1 focus:ring-indigo-500 ${isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300'
                        }`}
                      autoFocus
                    />
                    <button
                      type="submit"
                      disabled={!newTagName.trim()}
                      className="px-3 py-1.5 bg-[#111827] text-white text-xs font-medium rounded-xl hover:bg-black disabled:opacity-40 cursor-pointer"
                    >
                      Ajouter
                    </button>
                  </div>

                  {/* Color picker & presets */}
                  <div className="space-y-2 pt-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-medium text-slate-400">Couleur :</span>
                      {isCustomColor && (
                        <span className="text-[10px] font-mono font-medium text-slate-500 dark:text-slate-400 uppercase">
                          {currentHex}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      {/* Pastel Presets */}
                      <div className="flex items-center gap-1.5">
                        {PASTEL_COLORS.map((color) => {
                          const isSelected = newTagColor === color.id
                          return (
                            <button
                              key={color.id}
                              type="button"
                              onClick={() => setNewTagColor(color.id)}
                              style={{ backgroundColor: color.hex }}
                              title={color.name}
                              className={`w-6 h-6 rounded-full transition-all cursor-pointer relative flex items-center justify-center ${isSelected
                                ? 'scale-110 ring-2 ring-indigo-500 dark:ring-white ring-offset-2 dark:ring-offset-slate-900 shadow-xs'
                                : 'opacity-70 hover:opacity-100 hover:scale-105'
                                }`}
                            >
                              {isSelected && <Check size={11} className="text-slate-800" />}
                            </button>
                          )
                        })}
                      </div>

                      {/* Separator */}
                      <div className="h-5 w-px bg-slate-300 dark:bg-slate-700" />

                      {/* Custom Color Picker Input */}
                      <div className="flex items-center gap-2">
                        <div className="relative group flex items-center">
                          <input
                            type="color"
                            id="tag-custom-color-picker"
                            value={currentHex}
                            onChange={(e) => setNewTagColor(e.target.value)}
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                            title="Ouvrir le sélecteur de couleur"
                          />
                          <div
                            style={{
                              backgroundColor: isCustomColor ? currentHex : undefined,
                              background: !isCustomColor
                                ? 'conic-gradient(from 180deg at 50% 50%, #f43f5e, #f59e0b, #10b981, #06b6d4, #6366f1, #d946ef, #f43f5e)'
                                : undefined
                            }}
                            className={`w-6 h-6 rounded-full flex items-center justify-center transition-all cursor-pointer shadow-xs ${isCustomColor
                              ? 'scale-110 ring-2 ring-indigo-500 dark:ring-white ring-offset-2 dark:ring-offset-slate-900'
                              : 'opacity-80 group-hover:opacity-100 group-hover:scale-105'
                              }`}
                            title="Choisir une couleur personnalisée"
                          >
                            <Pipette
                              size={12}
                              className="text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.7)]"
                            />
                          </div>
                        </div>

                        {/* Hex text input */}
                        <div className="relative">
                          <input
                            type="text"
                            value={isCustomColor ? newTagColor : ''}
                            onChange={(e) => {
                              const val = e.target.value
                              setNewTagColor(val.startsWith('#') || val === '' ? val : '#' + val)
                            }}
                            placeholder={currentHex}
                            maxLength={7}
                            className={`w-20 px-2 py-1 text-[11px] font-mono rounded-lg border focus:outline-none focus:ring-1 focus:ring-indigo-500 uppercase ${isDark
                              ? 'bg-slate-900 border-slate-700 text-slate-200 placeholder:text-slate-600'
                              : 'bg-white border-slate-300 text-slate-800 placeholder:text-slate-400'
                              }`}
                            title="Code hexadécimal (#RRGGBB)"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </form>
              )}
            </div>

            {/* Assignees */}
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <User size={13} />
                Membres assignés
              </label>
              <div className="space-y-1.5">
                {teamMembers.map((member) => {
                  const isAssigned = selectedAssigneeIds.includes(member.id)
                  return (
                    <button
                      key={member.id}
                      type="button"
                      onClick={() => toggleAssignee(member.id)}
                      className={`w-full flex items-center justify-between p-2 rounded-xl text-left transition-colors cursor-pointer ${isAssigned
                        ? isDark
                          ? 'bg-slate-800 text-white'
                          : 'bg-indigo-50/80 text-indigo-900'
                        : isDark
                          ? 'hover:bg-slate-800/50 text-slate-400'
                          : 'hover:bg-slate-50 text-slate-600'
                        }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <img
                          src={member.avatar}
                          alt={member.name}
                          className="w-7 h-7 rounded-full object-cover"
                        />
                        <div>
                          <p className="text-xs font-semibold">{member.name}</p>
                          <p className="text-[10px] text-slate-400">{member.role}</p>
                        </div>
                      </div>
                      {isAssigned && <Check size={14} className="text-indigo-600 dark:text-indigo-400" />}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Footer Save */}
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="button"
              onClick={() => void handleSave()}
              disabled={isSaving}
              className="px-6 py-2.5 bg-[#111827] text-white text-xs font-semibold rounded-full hover:bg-black disabled:opacity-40 transition-all shadow-md cursor-pointer"
            >
              {isSaving ? 'Enregistrement...' : 'Enregistrer les modifications'}
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  )
}
