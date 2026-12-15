import { useCallback, useMemo, useState } from 'react'
import type { CompanyToast } from '../../types/company'
import { companyApi, type ApiFiscalRulesState } from '../../services/companyApi'
import { validateRuleAgainstPublicodes } from '../../engine'
import {
  DEFAULT_FISCAL_RULES,
  loadCustomFiscalRules,
  loadHiddenDefaultRuleIds,
  saveCustomFiscalRules as saveLocalCustomFiscalRules,
  saveHiddenDefaultRuleIds as saveLocalHiddenDefaultRuleIds,
  type FiscalRuleItem,
} from '../../data/fiscalRulesCatalog'
import { getErrorMessage } from './companyDefaults'

export function useCompanyFiscalRules(
  pushToast: (type: CompanyToast['type'], message: string) => void,
) {
  const [customFiscalRules, setCustomFiscalRules] = useState<FiscalRuleItem[]>(
    () => loadCustomFiscalRules(),
  )
  const [hiddenDefaultFiscalRuleIds, setHiddenDefaultFiscalRuleIds] = useState<string[]>(
    () => loadHiddenDefaultRuleIds(),
  )

  const hydrateFiscalRulesFromApi = useCallback(
    (apiFiscalRules: ApiFiscalRulesState | null) => {
      if (!apiFiscalRules) return
      const remoteCustom = apiFiscalRules.customRules ?? []
      const remoteHidden = apiFiscalRules.hiddenDefaultIds ?? []
      const localCustom = loadCustomFiscalRules()
      const localHidden = loadHiddenDefaultRuleIds()

      if (
        remoteCustom.length === 0 &&
        remoteHidden.length === 0 &&
        (localCustom.length > 0 || localHidden.length > 0)
      ) {
        setCustomFiscalRules(localCustom)
        setHiddenDefaultFiscalRuleIds(localHidden)
        void companyApi
          .saveFiscalRules({
            customRules: localCustom,
            hiddenDefaultIds: localHidden,
          })
          .catch(() => {})
      } else {
        setCustomFiscalRules(remoteCustom)
        setHiddenDefaultFiscalRuleIds(remoteHidden)
        saveLocalCustomFiscalRules(remoteCustom)
        saveLocalHiddenDefaultRuleIds(remoteHidden)
      }
    },
    [],
  )

  const saveFiscalRulesState = useCallback(
    async (nextCustom: FiscalRuleItem[], nextHidden?: string[]) => {
      const resolvedHidden = nextHidden ?? hiddenDefaultFiscalRuleIds
      setCustomFiscalRules(nextCustom)
      setHiddenDefaultFiscalRuleIds(resolvedHidden)
      saveLocalCustomFiscalRules(nextCustom)
      saveLocalHiddenDefaultRuleIds(resolvedHidden)
      try {
        await companyApi.saveFiscalRules({
          customRules: nextCustom,
          hiddenDefaultIds: resolvedHidden,
        })
      } catch (err) {
        pushToast(
          'error',
          getErrorMessage(
            err,
            'Sauvegarde Nextcloud des règles fiscales indisponible (conservé en local)',
          ),
        )
      }
    },
    [hiddenDefaultFiscalRuleIds, pushToast],
  )

  const fiscalRules = useMemo<FiscalRuleItem[]>(() => {
    const hiddenSet = new Set(hiddenDefaultFiscalRuleIds)
    const defaultIds = new Set(DEFAULT_FISCAL_RULES.map((r) => r.id))
    const customById = new Map(customFiscalRules.map((r) => [r.id, r]))

    const pureCustom = customFiscalRules.filter((r) => !defaultIds.has(r.id))
    const defaultsWithOverrides = DEFAULT_FISCAL_RULES.filter(
      (r) => !hiddenSet.has(r.id),
    ).map((def) => customById.get(def.id) ?? def)

    const merged = [...pureCustom, ...defaultsWithOverrides]
    return merged.map((rule) =>
      rule.executable
        ? { ...rule, validationStatus: validateRuleAgainstPublicodes(rule) }
        : rule,
    )
  }, [customFiscalRules, hiddenDefaultFiscalRuleIds])

  return {
    fiscalRules,
    customFiscalRules,
    hiddenDefaultFiscalRuleIds,
    saveFiscalRulesState,
    hydrateFiscalRulesFromApi,
  }
}
