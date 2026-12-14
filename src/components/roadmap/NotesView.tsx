import React, { useState } from 'react'
import { Plus, Trash2, BookOpen, Loader2, Save, RotateCcw } from 'lucide-react'
import { useRoadmap } from '../../context/RoadmapContext'

interface NotesViewProps {
  theme?: 'light' | 'dark'
}

interface NoteDraft {
  title: string
  content: string
}

export const NotesView: React.FC<NotesViewProps> = ({ theme = 'light' }) => {
  const {
    activeProjectNotes,
    isLoadingNotes,
    isSavingNote,
    createNote,
    updateNote,
    deleteNote,
  } = useRoadmap()

  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(
    activeProjectNotes[0]?.id || null
  )
  const [activeTab, setActiveTab] = useState<'editor' | 'preview'>('editor')
  const [draftsByNoteId, setDraftsByNoteId] = useState<Record<string, NoteDraft>>({})

  const isDark = theme === 'dark'

  // Note actuellement sélectionnée
  const currentNote =
    activeProjectNotes.find((n) => n.id === selectedNoteId) || activeProjectNotes[0]

  const currentDraft = currentNote ? draftsByNoteId[currentNote.id] : undefined
  const draftTitle = currentDraft?.title ?? currentNote?.title ?? ''
  const draftContent = currentDraft?.content ?? currentNote?.content ?? ''

  const hasUnsavedChanges = Boolean(
    currentNote &&
      (draftTitle !== currentNote.title || draftContent !== currentNote.content)
  )

  const setCurrentDraftField = (patch: Partial<NoteDraft>) => {
    if (!currentNote) return
    setDraftsByNoteId((prev) => {
      const existing = prev[currentNote.id] ?? {
        title: currentNote.title,
        content: currentNote.content,
      }
      const next: NoteDraft = {
        title: patch.title ?? existing.title,
        content: patch.content ?? existing.content,
      }
      if (next.title === currentNote.title && next.content === currentNote.content) {
        const rest = { ...prev }
        delete rest[currentNote.id]
        return rest
      }
      return { ...prev, [currentNote.id]: next }
    })
  }

  const handleSaveCurrentNote = async () => {
    if (!currentNote || !hasUnsavedChanges || isSavingNote) return
    const nextTitle = draftTitle.trim() || currentNote.title
    const saved = await updateNote({
      ...currentNote,
      title: nextTitle,
      content: draftContent,
    })
    if (saved) {
      setDraftsByNoteId((prev) => {
        const rest = { ...prev }
        delete rest[currentNote.id]
        return rest
      })
    }
  }

  const handleDiscardDraft = () => {
    if (!currentNote) return
    setDraftsByNoteId((prev) => {
      const rest = { ...prev }
      delete rest[currentNote.id]
      return rest
    })
  }

  const handleCreateNote = async () => {
    const created = await createNote(
      'Nouvelle note technique',
      '# Titre de la section\n\n- Point clé 1\n- Point clé 2\n\n```ts\n// Exemple de code\n```'
    )
    if (created) {
      setSelectedNoteId(created.id)
    }
  }

  const handleEditorKeyDown = (e: React.KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
      e.preventDefault()
      if (hasUnsavedChanges) {
        void handleSaveCurrentNote()
      }
    }
  }

  const renderSimpleMarkdown = (content: string) => {
    const lines = content.split('\n')
    return (
      <div className="space-y-2 text-xs leading-relaxed">
        {lines.map((line, idx) => {
          if (line.startsWith('# ')) {
            return (
              <h1 key={idx} className="text-base font-bold text-slate-900 dark:text-white mt-3">
                {line.replace('# ', '')}
              </h1>
            )
          }
          if (line.startsWith('## ')) {
            return (
              <h2 key={idx} className="text-sm font-bold text-slate-800 dark:text-slate-100 mt-2">
                {line.replace('## ', '')}
              </h2>
            )
          }
          if (line.startsWith('### ')) {
            return (
              <h3 key={idx} className="text-xs font-semibold text-slate-700 dark:text-slate-200 mt-1.5">
                {line.replace('### ', '')}
              </h3>
            )
          }
          if (line.startsWith('- [x] ')) {
            return (
              <div key={idx} className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
                <span className="w-3.5 h-3.5 rounded bg-emerald-500 text-white flex items-center justify-center text-[10px]">
                  ✓
                </span>
                <span>{line.replace('- [x] ', '')}</span>
              </div>
            )
          }
          if (line.startsWith('- [ ] ')) {
            return (
              <div key={idx} className="flex items-center gap-2 text-slate-500">
                <span className="w-3.5 h-3.5 rounded border border-slate-300 dark:border-slate-600 inline-block" />
                <span>{line.replace('- [ ] ', '')}</span>
              </div>
            )
          }
          if (line.startsWith('- ')) {
            return (
              <div key={idx} className="flex items-start gap-2 pl-2">
                <span className="text-indigo-500">•</span>
                <span>{line.replace('- ', '')}</span>
              </div>
            )
          }
          if (line.trim() === '') {
            return <div key={idx} className="h-1" />
          }
          return <p key={idx}>{line}</p>
        })}
      </div>
    )
  }

  return (
    <div
      className={`flex-1 rounded-3xl p-6 transition-all duration-300 backdrop-blur-md flex flex-col lg:flex-row gap-6 border ${
        isDark
          ? 'bg-slate-900/85 border-slate-700/60 shadow-[0_8px_32px_rgba(0,0,0,0.5)]'
          : 'bg-white/95 border-slate-100 shadow-[0_4px_24px_rgba(0,0,0,0.04)]'
      }`}
    >
      {/* Left Sidebar: Notes list */}
      <div className="w-full lg:w-72 flex flex-col border-b lg:border-b-0 lg:border-r border-slate-100 dark:border-slate-800 pr-0 lg:pr-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Notes du Projet ({activeProjectNotes.length})
          </h2>
          <button
            type="button"
            onClick={() => void handleCreateNote()}
            className="flex items-center gap-1 px-3 py-1 bg-[#111827] text-white text-xs font-semibold rounded-full hover:bg-black transition-colors cursor-pointer"
          >
            <Plus size={12} />
            <span>Note</span>
          </button>
        </div>

        <div className="space-y-1.5 overflow-y-auto max-h-[calc(100vh-420px)] pr-1 custom-scrollbar">
          {isLoadingNotes && activeProjectNotes.length === 0 ? (
            <div className="py-8 flex items-center justify-center">
              <Loader2 size={18} className="animate-spin text-indigo-500" />
            </div>
          ) : (
            activeProjectNotes.map((note) => {
              const isSelected = note.id === currentNote?.id
              const noteDraft = draftsByNoteId[note.id]
              const isDirty = Boolean(
                noteDraft &&
                  (noteDraft.title !== note.title || noteDraft.content !== note.content)
              )
              return (
                <button
                  key={note.id}
                  type="button"
                  onClick={() => setSelectedNoteId(note.id)}
                  className={`w-full text-left p-3 rounded-2xl transition-all cursor-pointer ${
                    isSelected
                      ? isDark
                        ? 'bg-slate-800 text-white font-medium border border-slate-700'
                        : 'bg-indigo-50/80 text-indigo-950 font-semibold border border-indigo-100 shadow-xs'
                      : isDark
                        ? 'text-slate-400 hover:text-white hover:bg-slate-800/40'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold truncate">
                      {noteDraft?.title ?? note.title}
                    </p>
                    {isDirty && (
                      <span
                        title="Modifications non enregistrées"
                        className="h-2 w-2 shrink-0 rounded-full bg-amber-500"
                      />
                    )}
                  </div>
                  <p className="text-[10px] text-slate-400 mt-0.5">{note.updatedAt}</p>
                </button>
              )
            })
          )}
        </div>
      </div>

      {/* Right Side: Note Editor & Markdown Preview */}
      {currentNote ? (
        <div className="flex-1 flex flex-col" onKeyDown={handleEditorKeyDown}>
          {/* Note Header */}
          <div className="flex flex-wrap items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800 gap-4">
            <div className="flex-1 min-w-[200px]">
              <input
                type="text"
                value={draftTitle}
                onChange={(e) => setCurrentDraftField({ title: e.target.value })}
                placeholder="Nom de la note..."
                className={`w-full text-base font-bold bg-transparent border-b border-transparent focus:border-indigo-500 focus:outline-none transition-colors ${
                  isDark ? 'text-white' : 'text-slate-900'
                }`}
              />
              <span className="text-[10px] text-slate-400 inline-flex items-center gap-2 mt-0.5">
                <span>Modifiée : {currentNote.updatedAt}</span>
                {hasUnsavedChanges && (
                  <span className="px-1.5 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 font-semibold">
                    Modifications non enregistrées
                  </span>
                )}
                {isSavingNote && (
                  <Loader2 size={10} className="animate-spin text-indigo-500" />
                )}
              </span>
            </div>

            {/* Save / Revert / Toggle editor & preview / Delete */}
            <div className="flex flex-wrap items-center gap-2">
              {hasUnsavedChanges && (
                <button
                  type="button"
                  onClick={handleDiscardDraft}
                  title="Annuler les modifications locales"
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-medium border transition-colors cursor-pointer ${
                    isDark
                      ? 'border-slate-700 text-slate-300 hover:bg-slate-800'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <RotateCcw size={12} />
                  <span>Annuler</span>
                </button>
              )}

              <button
                type="button"
                disabled={!hasUnsavedChanges || isSavingNote}
                onClick={() => void handleSaveCurrentNote()}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
                  !hasUnsavedChanges || isSavingNote
                    ? isDark
                      ? 'bg-slate-800 text-slate-500 border border-slate-700/60 cursor-not-allowed opacity-65'
                      : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed opacity-75'
                    : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm cursor-pointer'
                }`}
              >
                {isSavingNote ? (
                  <Loader2 size={13} className="animate-spin" />
                ) : (
                  <Save size={13} />
                )}
                <span>Enregistrer</span>
              </button>

              <div
                className={`inline-flex items-center p-0.5 rounded-xl border text-[11px] font-medium ${
                  isDark
                    ? 'bg-slate-800 border-slate-700'
                    : 'bg-slate-100 border-slate-200'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setActiveTab('editor')}
                  className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                    activeTab === 'editor'
                      ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs font-semibold'
                      : 'text-slate-500 hover:text-slate-800 dark:hover:text-white'
                  }`}
                >
                  Éditeur
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('preview')}
                  className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                    activeTab === 'preview'
                      ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs font-semibold'
                      : 'text-slate-500 hover:text-slate-800 dark:hover:text-white'
                  }`}
                >
                  Aperçu
                </button>
              </div>

              <button
                type="button"
                onClick={() => void deleteNote(currentNote.id)}
                title="Supprimer cette note"
                className="p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors cursor-pointer"
              >
                <Trash2 size={16} />
              </button>
            </div>
          </div>

          {/* Note Body */}
          <div className="flex-1 pt-4">
            {activeTab === 'editor' ? (
              <textarea
                value={draftContent}
                onChange={(e) => setCurrentDraftField({ content: e.target.value })}
                placeholder="Rédigez ici en Markdown (# Titres, - Listes, [x] Checklists, ``` code)..."
                className={`w-full h-[calc(100vh-450px)] p-4 rounded-2xl text-xs font-mono leading-relaxed border focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none ${
                  isDark
                    ? 'bg-slate-800/60 border-slate-700 text-slate-100'
                    : 'bg-slate-50 border-slate-200 text-slate-800'
                }`}
              />
            ) : (
              <div
                className={`w-full h-[calc(100vh-450px)] p-5 rounded-2xl border overflow-y-auto ${
                  isDark
                    ? 'bg-slate-800/40 border-slate-700 text-slate-200'
                    : 'bg-white border-slate-100 text-slate-700'
                }`}
              >
                {renderSimpleMarkdown(draftContent)}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center text-center p-8 text-slate-400">
          {isLoadingNotes ? (
            <>
              <Loader2 size={30} className="animate-spin text-indigo-500 mb-2" />
              <p className="text-xs">Chargement des notes Markdown...</p>
            </>
          ) : (
            <>
              <BookOpen size={40} className="mb-2 opacity-40" />
              <p className="text-sm font-semibold">Aucune note sélectionnée</p>
              <button
                type="button"
                onClick={() => void handleCreateNote()}
                className="mt-3 px-4 py-2 bg-[#111827] text-white text-xs font-semibold rounded-full hover:bg-black cursor-pointer"
              >
                Créer la première note
              </button>
            </>
          )}
        </div>
      )}
    </div>
  )
}
