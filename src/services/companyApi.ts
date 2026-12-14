import { apiFetch, apiUploadFormData } from './session'
import type { ScenarioParams } from '../engine/types'
import type { FiscalRuleItem } from '../data/fiscalRulesCatalog'
import { getApiBaseUrl } from './apiConfig'
import type {
  ArborescenceEdge,
  ArborescenceNode,
  CompanyDocument,
  CompanyRule,
  EntityType,
  RevolutTransaction,
} from '../types/company'

export class CompanyApiError extends Error {
  readonly status: number
  readonly details: unknown

  constructor(message: string, status: number, details?: unknown) {
    super(message)
    this.name = 'CompanyApiError'
    this.status = status
    this.details = details
  }
}

export interface ApiCompany {
  id: string
  name: string
  type: EntityType
  manager: string
  capital: number
  taxRegime: string
  revolutIban: string
  revolutBalance: number
  taxRate: number
  parentEntityId?: string
  description?: string
  folderPath: string
  rules: CompanyRule[]
  transactions: RevolutTransaction[]
}

export interface CreateCompanyPayload {
  name: string
  type: EntityType
  manager?: string
  capital?: number
  taxRegime?: string
  revolutIban?: string
  revolutBalance?: number
  taxRate?: number
  parentEntityId?: string
  description?: string
}

export type UpdateCompanyPayload = Partial<CreateCompanyPayload>

export interface CreateCompanyRulePayload {
  title: string
  category: 'legal' | 'custom'
  type: string
  value: string
  active?: boolean
  description?: string
}

export type UpdateCompanyRulePayload = Partial<CreateCompanyRulePayload>

export interface UpdateCompanyFileMetaPayload {
  category?: CompanyDocument['category']
  amountTTC?: number
  date?: string
  revolutMatched?: boolean
  matchedTransactionId?: string
}

export interface ApiArborescenceState {
  nodes: ArborescenceNode[]
  edges: ArborescenceEdge[]
  simulationAmount?: number
  flowModel?: Record<string, unknown>
  scenarioParams?: ScenarioParams
  updatedAt?: string
}

export interface ApiFiscalRulesState {
  customRules: FiscalRuleItem[]
  hiddenDefaultIds: string[]
  updatedAt?: string
}

export interface ApiCompanySchemaState {
  entityId: string
  nodes: ArborescenceNode[]
  edges: ArborescenceEdge[]
  updatedAt?: string
}

async function requestCompanyJson<T>(
  path: string,
  init: RequestInit = {}
): Promise<T> {
  const isFormData = init.body instanceof FormData
  const headers: Record<string, string> = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(init.headers as Record<string, string> | undefined),
  }

  const baseUrl = getApiBaseUrl()
  let response: Response
  try {
    response = await apiFetch(`${baseUrl}${path}`, {
      ...init,
      headers,
    })
  } catch (err) {
    throw new CompanyApiError(
      `Serveur API inaccessible (${baseUrl}). Vérifiez que l'API ERP/Nextcloud est démarrée.`,
      0,
      err
    )
  }

  if (!response.ok) {
    let errorBody: unknown = null
    try {
      errorBody = await response.json()
    } catch {
      errorBody = await response.text().catch(() => null)
    }

    const message =
      typeof errorBody === 'object' &&
      errorBody !== null &&
      'message' in errorBody
        ? Array.isArray((errorBody as { message: unknown }).message)
          ? (errorBody as { message: string[] }).message.join(', ')
          : String((errorBody as { message: unknown }).message)
        : `Erreur API (${response.status})`

    throw new CompanyApiError(message, response.status, errorBody)
  }

  if (response.status === 204) {
    return undefined as T
  }

  return (await response.json()) as T
}

export const companyApi = {
  // 1. Sociétés (WebDAV /NEXUS-ERP/Companies)
  fetchCompanies(): Promise<ApiCompany[]> {
    return requestCompanyJson<ApiCompany[]>('/companies')
  },

  createCompany(payload: CreateCompanyPayload): Promise<ApiCompany> {
    return requestCompanyJson<ApiCompany>('/companies', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },

  updateCompany(
    companyId: string,
    payload: UpdateCompanyPayload
  ): Promise<ApiCompany> {
    return requestCompanyJson<ApiCompany>(
      `/companies/${encodeURIComponent(companyId)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }
    )
  },

  deleteCompany(companyId: string): Promise<{ deleted: boolean; id: string }> {
    return requestCompanyJson(`/companies/${encodeURIComponent(companyId)}`, {
      method: 'DELETE',
    })
  },

  // 2. Règles d'entreprise
  addRule(
    companyId: string,
    payload: CreateCompanyRulePayload
  ): Promise<CompanyRule> {
    return requestCompanyJson<CompanyRule>(
      `/companies/${encodeURIComponent(companyId)}/rules`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    )
  },

  updateRule(
    companyId: string,
    ruleId: string,
    payload: UpdateCompanyRulePayload
  ): Promise<CompanyRule> {
    return requestCompanyJson<CompanyRule>(
      `/companies/${encodeURIComponent(companyId)}/rules/${encodeURIComponent(ruleId)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }
    )
  },

  deleteRule(
    companyId: string,
    ruleId: string
  ): Promise<{ deleted: boolean; ruleId: string }> {
    return requestCompanyJson(
      `/companies/${encodeURIComponent(companyId)}/rules/${encodeURIComponent(ruleId)}`,
      {
        method: 'DELETE',
      }
    )
  },

  // 3. Documents & Factures par société (WebDAV)
  fetchCompanyFiles(companyId: string): Promise<CompanyDocument[]> {
    return requestCompanyJson<CompanyDocument[]>(
      `/companies/${encodeURIComponent(companyId)}/files`
    )
  },

  async uploadCompanyFiles(
    companyId: string,
    files: FileList | File[],
    onProgress?: (percent: number) => void
  ): Promise<CompanyDocument[]> {
    const formData = new FormData()
    Array.from(files).forEach((file) => {
      formData.append('files', file)
    })

    let result: { status: number; responseText: string }
    try {
      result = await apiUploadFormData(
        `${getApiBaseUrl()}/companies/${encodeURIComponent(companyId)}/files/upload`,
        formData,
        onProgress
      )
    } catch (err) {
      throw new CompanyApiError(
        err instanceof Error
          ? err.message
          : "Erreur réseau lors de l'envoi des fichiers vers le serveur.",
        0
      )
    }

    if (result.status >= 200 && result.status < 300) {
      onProgress?.(100)
      try {
        return JSON.parse(result.responseText) as CompanyDocument[]
      } catch {
        return []
      }
    }

    let message = `Erreur lors de l'import (${result.status})`
    try {
      const body = JSON.parse(result.responseText) as {
        message?: string | string[]
      }
      if (body?.message) {
        message = Array.isArray(body.message)
          ? body.message.join(', ')
          : body.message
      }
    } catch {
      // keep default message
    }
    throw new CompanyApiError(message, result.status)
  },

  updateCompanyFileMeta(
    companyId: string,
    filename: string,
    payload: UpdateCompanyFileMetaPayload
  ): Promise<CompanyDocument> {
    return requestCompanyJson<CompanyDocument>(
      `/companies/${encodeURIComponent(companyId)}/files/${encodeURIComponent(filename)}/meta`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }
    )
  },

  getCompanyFileDownloadUrl(companyId: string, filename: string): string {
    return `${getApiBaseUrl()}/companies/${encodeURIComponent(companyId)}/files/${encodeURIComponent(filename)}/download`
  },

  async downloadCompanyFile(companyId: string, filename: string): Promise<void> {
    const url = this.getCompanyFileDownloadUrl(companyId, filename)
    const response = await apiFetch(url)
    if (!response.ok) {
      throw new CompanyApiError(
        `Échec du téléchargement de ${filename}`,
        response.status
      )
    }

    const blob = await response.blob()
    const blobUrl = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = blobUrl
    anchor.download = filename
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    URL.revokeObjectURL(blobUrl)
  },

  deleteCompanyFile(
    companyId: string,
    filename: string
  ): Promise<{ deleted: boolean; filename: string }> {
    return requestCompanyJson(
      `/companies/${encodeURIComponent(companyId)}/files/${encodeURIComponent(filename)}`,
      {
        method: 'DELETE',
      }
    )
  },

  // 4. Arborescence du groupe (Blocs & Liaisons sauvegardés sur Nextcloud)
  fetchArborescence(): Promise<ApiArborescenceState> {
    return requestCompanyJson<ApiArborescenceState>('/companies/arborescence')
  },

  saveArborescence(payload: {
    nodes: ArborescenceNode[]
    edges: ArborescenceEdge[]
    simulationAmount?: number
    flowModel?: Record<string, unknown>
    scenarioParams?: ScenarioParams
  }): Promise<ApiArborescenceState> {
    return requestCompanyJson<ApiArborescenceState>('/companies/arborescence', {
      method: 'PUT',
      body: JSON.stringify(payload),
    })
  },

  // 4b. Règles fiscales exécutables / personnalisées (.fiscal-rules.json sur Nextcloud)
  fetchFiscalRules(): Promise<ApiFiscalRulesState> {
    return requestCompanyJson<ApiFiscalRulesState>('/companies/fiscal-rules')
  },

  saveFiscalRules(payload: {
    customRules: FiscalRuleItem[]
    hiddenDefaultIds: string[]
  }): Promise<ApiFiscalRulesState> {
    return requestCompanyJson<ApiFiscalRulesState>('/companies/fiscal-rules', {
      method: 'PUT',
      body: JSON.stringify(payload),
    })
  },

  // 5. Schéma interactif propre à chaque société (.schema.json)
  fetchCompanySchema(companyId: string): Promise<ApiCompanySchemaState> {
    return requestCompanyJson<ApiCompanySchemaState>(
      `/companies/${encodeURIComponent(companyId)}/schema`
    )
  },

  saveCompanySchema(
    companyId: string,
    payload: {
      nodes: ArborescenceNode[]
      edges: ArborescenceEdge[]
    }
  ): Promise<ApiCompanySchemaState> {
    return requestCompanyJson<ApiCompanySchemaState>(
      `/companies/${encodeURIComponent(companyId)}/schema`,
      {
        method: 'PUT',
        body: JSON.stringify(payload),
      }
    )
  },
}
