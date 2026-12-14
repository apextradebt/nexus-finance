import { useCallback, useMemo, useState } from 'react'
import { roadmapApi } from '../../services/roadmapApi'
import type { Project, ProjectFile, ProjectNote, TeamMember } from '../../types/roadmap'
import { getErrorMessage, mapApiFile, mapApiNote } from './roadmapHelpers'
import type { PushToastFn } from './roadmapTypes'

interface UseRoadmapFilesNotesArgs {
  activeProject: Project | null
  resolvedProjectId: string
  teamMembers: TeamMember[]
  pushToast: PushToastFn
}

export function useRoadmapFilesNotes({
  activeProject,
  resolvedProjectId,
  teamMembers,
  pushToast,
}: UseRoadmapFilesNotesArgs) {
  const [files, setFiles] = useState<ProjectFile[]>([])
  const [notes, setNotes] = useState<ProjectNote[]>([])
  const [isLoadingFiles, setIsLoadingFiles] = useState(false)
  const [isLoadingNotes, setIsLoadingNotes] = useState(false)
  const [isSavingNote, setIsSavingNote] = useState(false)

  const refreshFiles = useCallback(async () => {
    if (!resolvedProjectId) return
    setIsLoadingFiles(true)
    try {
      const apiFiles = await roadmapApi.fetchProjectFiles(resolvedProjectId)
      setFiles(apiFiles.map((f) => mapApiFile(resolvedProjectId, f, teamMembers)))
    } catch (err) {
      pushToast('error', getErrorMessage(err, 'Impossible de charger les fichiers WebDAV'))
    } finally {
      setIsLoadingFiles(false)
    }
  }, [resolvedProjectId, teamMembers, pushToast])

  const refreshNotes = useCallback(async () => {
    if (!resolvedProjectId) return
    setIsLoadingNotes(true)
    try {
      const apiNotes = await roadmapApi.fetchProjectNotes(resolvedProjectId)
      setNotes(apiNotes.map(mapApiNote))
    } catch (err) {
      pushToast('error', getErrorMessage(err, 'Impossible de charger les notes Markdown'))
    } finally {
      setIsLoadingNotes(false)
    }
  }, [resolvedProjectId, pushToast])

  const activeProjectFiles = useMemo(
    () =>
      activeProject
        ? files.filter((f) => f.projectId === activeProject.id)
        : [],
    [files, activeProject]
  )

  const activeProjectNotes = useMemo(
    () =>
      activeProject
        ? notes.filter((n) => n.projectId === activeProject.id)
        : [],
    [notes, activeProject]
  )

  const uploadFiles = useCallback(
    async (
      fileList: FileList | File[],
      onProgress?: (percent: number) => void
    ): Promise<ProjectFile[]> => {
      if (!activeProject) return []
      try {
        const uploaded = await roadmapApi.uploadProjectFiles(
          activeProject.id,
          fileList,
          onProgress
        )
        const mapped = uploaded.map((f) => mapApiFile(activeProject.id, f, teamMembers))
        await refreshFiles()
        pushToast(
          'success',
          uploaded.length > 1
            ? `${uploaded.length} fichiers importés sur Nextcloud`
            : 'Fichier importé sur Nextcloud'
        )
        return mapped
      } catch (err) {
        pushToast('error', getErrorMessage(err, "Échec de l'import du fichier"))
        return []
      }
    },
    [activeProject, teamMembers, pushToast, refreshFiles]
  )

  const uploadFile = useCallback(
    async (file: File): Promise<ProjectFile | null> => {
      const list = await uploadFiles([file])
      return list[0] ?? null
    },
    [uploadFiles]
  )

  const downloadFile = useCallback(
    async (filename: string) => {
      if (!activeProject) return
      try {
        const savedPath = await roadmapApi.downloadProjectFile(activeProject.id, filename)
        if (savedPath) {
          pushToast('success', `Fichier enregistré : ${savedPath}`)
        }
      } catch (err) {
        pushToast(
          'error',
          getErrorMessage(err, `Échec du téléchargement de ${filename}`)
        )
      }
    },
    [activeProject, pushToast]
  )

  const deleteFile = useCallback(
    async (fileIdOrName: string) => {
      if (!activeProject) return
      const snapshot = files
      setFiles((prev) =>
        prev.filter((f) => f.id !== fileIdOrName && f.name !== fileIdOrName)
      )
      try {
        await roadmapApi.deleteProjectFile(activeProject.id, fileIdOrName)
        pushToast('success', 'Fichier supprimé de Nextcloud')
      } catch (err) {
        setFiles(snapshot)
        pushToast('error', getErrorMessage(err, 'Échec de la suppression du fichier'))
      }
    },
    [activeProject, files, pushToast]
  )

  const createNote = useCallback(
    async (title: string, content: string): Promise<ProjectNote | null> => {
      if (!activeProject) return null
      try {
        const created = await roadmapApi.createProjectNote(activeProject.id, {
          title,
          content,
        })
        const mapped = mapApiNote(created)
        setNotes((prev) => [mapped, ...prev])
        pushToast('success', 'Note Markdown créée sur Nextcloud')
        return mapped
      } catch (err) {
        pushToast('error', getErrorMessage(err, 'Échec de la création de la note'))
        return null
      }
    },
    [activeProject, pushToast]
  )

  const updateNote = useCallback(
    async (note: ProjectNote): Promise<ProjectNote | null> => {
      if (!activeProject) return null
      setIsSavingNote(true)
      try {
        const saved = await roadmapApi.saveProjectNote(
          activeProject.id,
          note.id,
          {
            title: note.title,
            content: note.content,
          }
        )
        const mapped = mapApiNote(saved)
        setNotes((prev) =>
          prev.map((n) => (n.id === note.id ? mapped : n))
        )
        pushToast('success', 'Note enregistrée sur Nextcloud')
        return mapped
      } catch (err) {
        pushToast(
          'error',
          getErrorMessage(err, 'Échec de la sauvegarde de la note')
        )
        return null
      } finally {
        setIsSavingNote(false)
      }
    },
    [activeProject, pushToast]
  )

  const deleteNote = useCallback(
    async (noteId: string) => {
      if (!activeProject) return
      const snapshot = notes
      setNotes((prev) => prev.filter((n) => n.id !== noteId))
      try {
        await roadmapApi.deleteProjectNote(activeProject.id, noteId)
        pushToast('success', 'Note supprimée')
      } catch (err) {
        setNotes(snapshot)
        pushToast('error', getErrorMessage(err, 'Échec de la suppression de la note'))
      }
    },
    [activeProject, notes, pushToast]
  )

  return {
    files,
    activeProjectFiles,
    notes,
    activeProjectNotes,
    isLoadingFiles,
    isLoadingNotes,
    isSavingNote,
    refreshFiles,
    refreshNotes,
    uploadFiles,
    uploadFile,
    downloadFile,
    deleteFile,
    createNote,
    updateNote,
    deleteNote,
  }
}
