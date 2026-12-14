import type { FiscalRuleItem } from './fiscalRulesCatalog'

const CUSTOM_RULES_STORAGE_KEY = 'nexus_fiscal_rules_custom_v1'
const HIDDEN_DEFAULT_RULES_KEY = 'nexus_fiscal_rules_hidden_v1'

export function loadCustomFiscalRules(): FiscalRuleItem[] {
  try {
    const raw = localStorage.getItem(CUSTOM_RULES_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as FiscalRuleItem[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function saveCustomFiscalRules(rules: FiscalRuleItem[]): void {
  try {
    localStorage.setItem(CUSTOM_RULES_STORAGE_KEY, JSON.stringify(rules))
  } catch {
    // ignore
  }
}

export function loadHiddenDefaultRuleIds(): string[] {
  try {
    const raw = localStorage.getItem(HIDDEN_DEFAULT_RULES_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as string[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function saveHiddenDefaultRuleIds(ids: string[]): void {
  try {
    localStorage.setItem(HIDDEN_DEFAULT_RULES_KEY, JSON.stringify(ids))
  } catch {
    // ignore
  }
}
