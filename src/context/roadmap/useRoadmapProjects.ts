import { useCallback, useEffect, useMemo, useState } from 'react'
import { roadmapApi } from '../../services/roadmapApi'
import type { Project } from '../../types/roadmap'
import { getErrorMessage, mapApiProject } from './roadmapHelpers'
import type {
  MergeMembersFn,
  ProjectExtraFields,
  ProjectUpdateFields,
  PushToastFn,
} from './roadmapTypes'

interface UseRoadmapProjectsArgs {
  mergeMembers: MergeMembersFn
  pushToast: PushToastFn
  onProjectSwitch: () => void
}

export function useRoadmapProjects({
  mergeMembers,
  pushToast,
  onProjectSwitch,
}: UseRoadmapProjectsArgs) {
  const [projects, setProjects] = useState<Project[]>([])
  const [activeProjectId, setActiveProjectIdState] = useState<string>('')
  const [isLoadingProjects, setIsLoadingProjects] = useState(true)
  const [apiError, setApiError] = useState<string | null>(null)

  const refreshProjects = useCallback(async () => {
    setIsLoadingProjects(true)
    setApiError(null)
    try {
      const apiProjects = await roadmapApi.fetchProjects()
      const allMembers = apiProjects.flatMap((p) => p.members ?? [])
      mergeMembers(allMembers)
      const mapped = apiProjects.map(mapApiProject)
      setProjects(mapped)
      setActiveProjectIdState((prev) => {
        if (prev && mapped.some((p) => p.id === prev)) return prev
        return mapped[0]?.id ?? ''
      })
    } catch (err) {
      const msg = getErrorMessage(err, 'Impossible de charger les projets Nextcloud')
      setApiError(msg)
      pushToast('error', msg)
    } finally {
      setIsLoadingProjects(false)
    }
  }, [mergeMembers, pushToast])

  useEffect(() => {
    void refreshProjects()
  }, [refreshProjects])

  const activeProject = useMemo(
    () => projects.find((p) => p.id === activeProjectId) || projects[0] || null,
    [projects, activeProjectId]
  )

  const setActiveProjectId = useCallback(
    (id: string) => {
      setActiveProjectIdState(id)
      onProjectSwitch()
    },
    [onProjectSwitch]
  )

  const createProject = useCallback(
    async (
      name: string,
      description: string,
      color = '6366F1',
      members?: string[],
      companyId?: string,
      extra?: ProjectExtraFields
    ): Promise<Project | null> => {
      try {
        const created = await roadmapApi.createProject({
          title: name,
          description,
          color,
          members,
          companyId,
          category: extra?.category,
          externalUrl: extra?.externalUrl,
          budget: extra?.budget,
        })
        mergeMembers(created.members ?? [])
        const mapped = mapApiProject(created)
        setProjects((prev) => [mapped, ...prev])
        setActiveProjectIdState(mapped.id)
        pushToast('success', 'Projet créé sur Nextcloud')
        return mapped
      } catch (err) {
        pushToast('error', getErrorMessage(err, 'Échec de la création du projet'))
        return null
      }
    },
    [mergeMembers, pushToast]
  )

  const updateProject = useCallback(
    async (projectId: string, updates: ProjectUpdateFields) => {
      try {
        const updated = await roadmapApi.updateProject(projectId, updates)
        mergeMembers(updated.members ?? [])
        const mapped = mapApiProject(updated)
        setProjects((prev) =>
          prev.map((p) => (p.id === projectId ? mapped : p))
        )
        pushToast('success', 'Projet mis à jour')
      } catch (err) {
        pushToast('error', getErrorMessage(err, 'Échec de la mise à jour du projet'))
      }
    },
    [mergeMembers, pushToast]
  )

  const updateProjectDescription = useCallback(
    async (projectId: string, description: string) => {
      await updateProject(projectId, { description })
    },
    [updateProject]
  )

  const toggleProjectMember = useCallback(
    async (projectId: string, memberId: string) => {
      const target = projects.find((p) => p.id === projectId)
      if (!target) return
      const exists = target.teamMemberIds.includes(memberId)
      const nextMembers = exists
        ? target.teamMemberIds.filter((id) => id !== memberId)
        : [...target.teamMemberIds, memberId]

      await updateProject(projectId, { members: nextMembers })
    },
    [projects, updateProject]
  )

  const deleteProject = useCallback(
    async (projectId: string, archive = false) => {
      try {
        await roadmapApi.deleteProject(projectId, archive)
        setProjects((prev) => {
          const remaining = prev.filter((p) => p.id !== projectId)
          setActiveProjectIdState((curr) =>
            curr === projectId ? remaining[0]?.id ?? '' : curr
          )
          return remaining
        })
        pushToast(
          'success',
          archive ? 'Projet archivé sur Nextcloud' : 'Projet supprimé'
        )
      } catch (err) {
        pushToast('error', getErrorMessage(err, 'Échec de la suppression du projet'))
      }
    },
    [pushToast]
  )

  return {
    projects,
    activeProject,
    setActiveProjectId,
    createProject,
    updateProject,
    updateProjectDescription,
    toggleProjectMember,
    deleteProject,
    isLoadingProjects,
    apiError,
    refreshProjects,
  }
}
