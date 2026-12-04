import React, { useState } from 'react'
import { Check, Pipette, Plus, Sparkles, Tag as TagIcon } from 'lucide-react'
import {
  PROJECT_TAG_PRESETS,
  type PastelColor,
  type ProjectCategory,
  type Tag,
} from '../../../types/roadmap'
import { getPastelTagStyles, getTagCustomStyles } from '../../../utils/tagStyles'

const PASTEL_COLORS: { id: PastelColor; name: string; hex: string }[] = [
  { id: 'mint', name: 'Menthe', hex: '#6EE7B7' },
  { id: 'lavender', name: 'Lavande', hex: '#A5B4FC' },
  { id: 'peach', name: 'Pêche', hex: '#FCA5A5' },
  { id: 'amber', name: 'Ambre', hex: '#FCD34D' },
  { id: 'sky', name: 'Bleu ciel', hex: '#7DD3FC' },
]

const isValidHex = (hex: string) => /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/.test(hex)

const getValidHex = (color: string): string => {
  const preset = PASTEL_COLORS.find((c) => c.id === color)
  if (preset) return preset.hex
  if (/^#([0-9A-Fa-f]{6})$/.test(color)) return color
  if (/^#([0-9A-Fa-f]{3})$/.test(color)) {
    return `#${color[1]}${color[1]}${color[2]}${color[2]}${color[3]}${color[3]}`
  }
  return '#A5B4FC'
}

interface TaskTagsSectionProps {
  projectCategory: ProjectCategory
  availableTags: Tag[]
  selectedTagIds: string[]
  onToggleTag: (tagId: string) => Promise<void>
  onCreateAndSelectTag: (name: string, color: PastelColor) => Promise<void>
  isDark: boolean
  inputCls: string
}

export const TaskTagsSection: React.FC<TaskTagsSectionProps> = ({
  projectCategory,
  availableTags,
  selectedTagIds,
  onToggleTag,
  onCreateAndSelectTag,
  isDark,
  inputCls,
}) => {
  const [isCreating, setIsCreating] = useState(false)
  const [newTagName, setNewTagName] = useState('')
  const [newTagColor, setNewTagColor] = useState<PastelColor>('lavender')

  const presets = PROJECT_TAG_PRESETS[projectCategory] ?? PROJECT_TAG_PRESETS.informatique
  const isCustomColor = !PASTEL_COLORS.some((c) => c.id === newTagColor)
  const currentHex = getValidHex(newTagColor)

  const extraTags = availableTags.filter(
    (t) => !presets.some((p) => p.name.toLowerCase() === t.name.trim().toLowerCase()),
  )

  const handlePresetClick = async (preset: { name: string; color: PastelColor }) => {
    const existing = availableTags.find(
      (t) => t.name.trim().toLowerCase() === preset.name.toLowerCase(),
    )
    if (existing) {
      await onToggleTag(existing.id)
      return
    }
    await onCreateAndSelectTag(preset.name, preset.color)
  }

  const handleSubmitNewTag = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newTagName.trim()) return
    const resolvedColor =
      newTagColor.startsWith('#') && !isValidHex(newTagColor) ? 'lavender' : newTagColor
    await onCreateAndSelectTag(newTagName.trim(), resolvedColor)
    setNewTagName('')
    setNewTagColor('lavender')
    setIsCreating(false)
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
          <TagIcon size={13} />
          Tags de projet
        </label>
        <button
          type="button"
          onClick={() => setIsCreating((v) => !v)}
          className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 cursor-pointer"
        >
          <Plus size={13} />
          <span>Nouveau tag projet</span>
        </button>
      </div>

      <div className="mb-2.5">
        <p className="text-[10px] font-semibold text-slate-400 mb-1.5 flex items-center gap-1">
          <Sparkles size={11} className="text-indigo-500" />
          Suggestions pour ce projet :
        </p>
        <div className="flex flex-wrap gap-1.5">
          {presets.map((preset) => {
            const matched = availableTags.find(
              (t) => t.name.trim().toLowerCase() === preset.name.toLowerCase(),
            )
            const isSelected = Boolean(matched && selectedTagIds.includes(matched.id))
            return (
              <button
                key={preset.name}
                type="button"
                onClick={() => void handlePresetClick(preset)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition-all cursor-pointer flex items-center gap-1 ${getPastelTagStyles(
                  preset.color,
                  isDark,
                )} ${
                  isSelected
                    ? 'ring-2 ring-indigo-500 font-semibold shadow-xs'
                    : 'opacity-75 hover:opacity-100'
                }`}
              >
                {preset.name}
                {isSelected ? <Check size={11} /> : <Plus size={10} className="opacity-60" />}
              </button>
            )
          })}
        </div>
      </div>

      {extraTags.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-1">
          {extraTags.map((tag) => {
            const isSelected = selectedTagIds.includes(tag.id)
            return (
              <button
                key={tag.id}
                type="button"
                onClick={() => void onToggleTag(tag.id)}
                style={getTagCustomStyles(tag.color, isDark)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition-all cursor-pointer flex items-center gap-1 ${getPastelTagStyles(
                  tag.color,
                  isDark,
                )} ${
                  isSelected ? 'ring-2 ring-indigo-500 font-semibold' : 'opacity-60 hover:opacity-100'
                }`}
              >
                {tag.name}
                {isSelected && <Check size={11} />}
              </button>
            )
          })}
        </div>
      )}

      {isCreating && (
        <form
          onSubmit={(e) => void handleSubmitNewTag(e)}
          className={`mt-3 p-3.5 rounded-2xl border space-y-3 ${
            isDark ? 'bg-slate-800/80 border-slate-700' : 'bg-slate-50 border-slate-200'
          }`}
        >
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={newTagName}
              onChange={(e) => setNewTagName(e.target.value)}
              placeholder="Nom du tag projet..."
              className={inputCls}
              autoFocus
            />
            <button
              type="submit"
              disabled={!newTagName.trim()}
              className="px-3 py-2 bg-[#111827] text-white text-xs font-medium rounded-xl hover:bg-black disabled:opacity-40 cursor-pointer"
            >
              Ajouter
            </button>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {PASTEL_COLORS.map((color) => (
              <button
                key={color.id}
                type="button"
                onClick={() => setNewTagColor(color.id)}
                style={{ backgroundColor: color.hex }}
                className={`w-6 h-6 rounded-full cursor-pointer flex items-center justify-center ${
                  newTagColor === color.id ? 'ring-2 ring-indigo-500 scale-110' : 'opacity-75'
                }`}
              >
                {newTagColor === color.id && <Check size={11} className="text-slate-800" />}
              </button>
            ))}
            <div className="relative flex items-center">
              <input
                type="color"
                value={currentHex}
                onChange={(e) => setNewTagColor(e.target.value)}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
              />
              <div
                style={{
                  backgroundColor: isCustomColor ? currentHex : undefined,
                  background: !isCustomColor
                    ? 'conic-gradient(from 180deg at 50% 50%, #f43f5e, #f59e0b, #10b981, #06b6d4, #6366f1, #d946ef, #f43f5e)'
                    : undefined,
                }}
                className="w-6 h-6 rounded-full flex items-center justify-center"
              >
                <Pipette size={11} className="text-white" />
              </div>
            </div>
          </div>
        </form>
      )}
    </div>
  )
}
