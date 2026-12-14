import { useCallback, type Dispatch, type SetStateAction } from 'react'
import type {
  CompanyDocument,
  CompanyEntity,
  CompanyRule,
  CompanyToast,
  EntityType,
  TaxRegime,
} from '../../types/company'
import { companyApi } from '../../services/companyApi'
import { getErrorMessage, mapApiCompanyToEntity } from './companyDefaults'
import type { CreateEntityOptions } from './companyContextTypes'

interface UseCompanyOperationsParams {
  entities: CompanyEntity[]
  setEntities: Dispatch<SetStateAction<CompanyEntity[]>>
  activeEntity: CompanyEntity | null
  activeEntityId: string
  setActiveEntityIdState: Dispatch<SetStateAction<string>>
  rules: CompanyRule[]
  setRules: Dispatch<SetStateAction<CompanyRule[]>>
  documentsByEntity: Record<string, CompanyDocument[]>
  setDocumentsByEntity: Dispatch<SetStateAction<Record<string, CompanyDocument[]>>>
  setIsLoadingFiles: Dispatch<SetStateAction<boolean>>
  apiError: string | null
  pushToast: (type: CompanyToast['type'], message: string) => void
  syncArborescenceFromServer: () => Promise<void>
  removeEntityFromArborescence: (entityId: string) => void
}

export function useCompanyOperations({
  entities,
  setEntities,
  activeEntity,
  activeEntityId,
  setActiveEntityIdState,
  rules,
  setRules,
  documentsByEntity,
  setDocumentsByEntity,
  setIsLoadingFiles,
  apiError,
  pushToast,
  syncArborescenceFromServer,
  removeEntityFromArborescence,
}: UseCompanyOperationsParams) {
  const refreshFiles = useCallback(async () => {
    if (!activeEntity?.id) return
    setIsLoadingFiles(true)
    try {
      const files = await companyApi.fetchCompanyFiles(activeEntity.id)
      setDocumentsByEntity((prev) => ({
        ...prev,
        [activeEntity.id]: files,
      }))
    } catch (err) {
      if (!apiError) {
        pushToast(
          'error',
          getErrorMessage(err, 'Impossible de charger les documents Nextcloud'),
        )
      }
    } finally {
      setIsLoadingFiles(false)
    }
  }, [activeEntity?.id, apiError, pushToast, setDocumentsByEntity, setIsLoadingFiles])

  const createEntity = useCallback(
    async (
      name: string,
      type: EntityType,
      manager: string,
      capital: number,
      taxRegime: TaxRegime,
      revolutIban: string,
      customBalance?: number,
      customDescription?: string,
      options?: CreateEntityOptions,
    ): Promise<CompanyEntity | null> => {
      try {
        const created = await companyApi.createCompany({
          name,
          type,
          manager,
          capital,
          taxRegime,
          revolutIban: revolutIban || undefined,
          revolutBalance: customBalance,
          description: customDescription,
          parentEntityId: options?.parentEntityId || undefined,
          taxRate: options?.taxRate,
        })

        const mapped = mapApiCompanyToEntity(created)
        setEntities((prev) => [...prev, mapped])
        setActiveEntityIdState(mapped.id)

        const reglesCreees: CompanyRule[] = []
        for (const regle of options?.rules ?? []) {
          try {
            reglesCreees.push(
              await companyApi.addRule(mapped.id, { ...regle, active: true }),
            )
          } catch (err) {
            pushToast(
              'error',
              getErrorMessage(err, `Règle « ${regle.title} » non enregistrée`),
            )
          }
        }
        if (reglesCreees.length) setRules((prev) => [...reglesCreees, ...prev])

        await syncArborescenceFromServer()

        pushToast(
          'success',
          `Société "${mapped.name}" créée sur Nextcloud (${created.folderPath})`,
        )
        return mapped
      } catch (err) {
        pushToast(
          'error',
          getErrorMessage(err, 'Échec de la création de la société'),
        )
        return null
      }
    },
    [pushToast, setActiveEntityIdState, setEntities, setRules, syncArborescenceFromServer],
  )

  const deleteEntity = useCallback(
    async (entityId: string) => {
      if (entities.length <= 1) {
        pushToast('error', 'Au moins une structure doit rester dans le groupe')
        return
      }
      const snapshot = entities
      const remaining = entities.filter((e) => e.id !== entityId)
      setEntities(remaining)
      if (activeEntityId === entityId && remaining[0]) {
        setActiveEntityIdState(remaining[0].id)
      }

      try {
        await companyApi.deleteCompany(entityId)
        removeEntityFromArborescence(entityId)
        pushToast('success', 'Société supprimée de Nextcloud')
      } catch (err) {
        setEntities(snapshot)
        pushToast(
          'error',
          getErrorMessage(err, 'Échec de la suppression de la société'),
        )
      }
    },
    [
      activeEntityId,
      entities,
      pushToast,
      removeEntityFromArborescence,
      setActiveEntityIdState,
      setEntities,
    ],
  )

  const addRule = useCallback(
    async (
      title: string,
      category: 'legal' | 'custom',
      type: string,
      value: string,
      description: string = '',
    ): Promise<CompanyRule | null> => {
      if (!activeEntity?.id) return null
      try {
        const created = await companyApi.addRule(activeEntity.id, {
          title,
          category,
          type,
          value,
          active: true,
          description,
        })
        setRules((prev) => [created, ...prev])
        pushToast('success', 'Règle enregistrée sur Nextcloud')
        return created
      } catch (err) {
        pushToast(
          'error',
          getErrorMessage(err, "Échec de l'enregistrement de la règle"),
        )
        return null
      }
    },
    [activeEntity?.id, pushToast, setRules],
  )

  const toggleRule = useCallback(
    async (ruleId: string) => {
      const target = rules.find((r) => r.id === ruleId)
      if (!target) return

      const nextActive = !target.active
      setRules((prev) =>
        prev.map((r) => (r.id === ruleId ? { ...r, active: nextActive } : r)),
      )

      try {
        await companyApi.updateRule(target.entityId, ruleId, { active: nextActive })
      } catch (err) {
        setRules((prev) =>
          prev.map((r) => (r.id === ruleId ? { ...r, active: target.active } : r)),
        )
        pushToast('error', getErrorMessage(err, 'Impossible de modifier la règle'))
      }
    },
    [pushToast, rules, setRules],
  )

  const deleteRule = useCallback(
    async (ruleId: string) => {
      const target = rules.find((r) => r.id === ruleId)
      if (!target) return

      const snapshot = rules
      setRules((prev) => prev.filter((r) => r.id !== ruleId))

      try {
        await companyApi.deleteRule(target.entityId, ruleId)
        pushToast('info', 'Règle supprimée')
      } catch (err) {
        setRules(snapshot)
        pushToast('error', getErrorMessage(err, 'Impossible de supprimer la règle'))
      }
    },
    [pushToast, rules, setRules],
  )

  const uploadFiles = useCallback(
    async (
      fileList: FileList | File[],
      onProgress?: (percent: number) => void,
    ): Promise<CompanyDocument[]> => {
      if (!activeEntity?.id) return []
      try {
        const uploaded = await companyApi.uploadCompanyFiles(
          activeEntity.id,
          fileList,
          onProgress,
        )
        setDocumentsByEntity((prev) => {
          const existing = prev[activeEntity.id] ?? []
          const uploadedNames = new Set(uploaded.map((u) => u.name))
          const filtered = existing.filter((d) => !uploadedNames.has(d.name))
          return {
            ...prev,
            [activeEntity.id]: [...uploaded, ...filtered],
          }
        })
        pushToast(
          'success',
          `${uploaded.length} document(s) sauvegardé(s) dans ${activeEntity.name} (Nextcloud)`,
        )
        return uploaded
      } catch (err) {
        pushToast(
          'error',
          getErrorMessage(err, "Échec de l'import vers Nextcloud"),
        )
        return []
      }
    },
    [activeEntity?.id, activeEntity?.name, pushToast, setDocumentsByEntity],
  )

  const uploadDocument = useCallback(
    async (file: File): Promise<CompanyDocument | null> => {
      const res = await uploadFiles([file])
      return res[0] ?? null
    },
    [uploadFiles],
  )

  const downloadDocument = useCallback(
    async (filename: string) => {
      if (!activeEntity?.id) return
      try {
        const savedPath = await companyApi.downloadCompanyFile(activeEntity.id, filename)
        if (savedPath) {
          pushToast('success', `Document enregistré : ${savedPath}`)
        }
      } catch (err) {
        pushToast(
          'error',
          getErrorMessage(err, `Impossible de télécharger ${filename}`),
        )
      }
    },
    [activeEntity?.id, pushToast],
  )

  const deleteDocument = useCallback(
    async (filenameOrId: string) => {
      if (!activeEntity?.id) return
      const currentDocs = documentsByEntity[activeEntity.id] ?? []
      const target = currentDocs.find(
        (d) => d.name === filenameOrId || d.id === filenameOrId,
      )
      const filename = target?.name ?? filenameOrId

      setDocumentsByEntity((prev) => ({
        ...prev,
        [activeEntity.id]: (prev[activeEntity.id] ?? []).filter(
          (d) => d.name !== filename && d.id !== filenameOrId,
        ),
      }))

      try {
        await companyApi.deleteCompanyFile(activeEntity.id, filename)
        pushToast('info', `Document "${filename}" supprimé de Nextcloud`)
      } catch (err) {
        setDocumentsByEntity((prev) => ({
          ...prev,
          [activeEntity.id]: currentDocs,
        }))
        pushToast(
          'error',
          getErrorMessage(err, 'Échec de la suppression du document'),
        )
      }
    },
    [activeEntity?.id, documentsByEntity, pushToast, setDocumentsByEntity],
  )

  const updateDocumentMeta = useCallback(
    async (
      filename: string,
      meta: Partial<
        Pick<CompanyDocument, 'category' | 'amountTTC' | 'revolutMatched'>
      >,
    ) => {
      if (!activeEntity?.id) return
      const currentDocs = documentsByEntity[activeEntity.id] ?? []
      setDocumentsByEntity((prev) => ({
        ...prev,
        [activeEntity.id]: (prev[activeEntity.id] ?? []).map((d) =>
          d.name === filename ? { ...d, ...meta } : d,
        ),
      }))

      try {
        const updated = await companyApi.updateCompanyFileMeta(
          activeEntity.id,
          filename,
          meta,
        )
        setDocumentsByEntity((prev) => ({
          ...prev,
          [activeEntity.id]: (prev[activeEntity.id] ?? []).map((d) =>
            d.name === filename ? updated : d,
          ),
        }))
        pushToast('success', 'Métadonnées du document mises à jour')
      } catch (err) {
        setDocumentsByEntity((prev) => ({
          ...prev,
          [activeEntity.id]: currentDocs,
        }))
        pushToast(
          'error',
          getErrorMessage(err, 'Impossible de mettre à jour le document'),
        )
      }
    },
    [activeEntity?.id, documentsByEntity, pushToast, setDocumentsByEntity],
  )

  return {
    refreshFiles,
    createEntity,
    deleteEntity,
    addRule,
    toggleRule,
    deleteRule,
    uploadFiles,
    uploadDocument,
    downloadDocument,
    deleteDocument,
    updateDocumentMeta,
  }
}
