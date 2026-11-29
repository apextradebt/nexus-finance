import type {
  ArborescenceEdge,
  ArborescenceNode,
  CompanyEntity,
} from '../types/company'
import type {
  InvoiceClient,
  InvoiceIssuer,
  LocalPendingDocument,
} from '../types/invoice'

export const HIDDEN_CLIENTS_FILENAME = '.nexus-clients.json'

const clientsKey = (entityId: string) => `nexus_company_clients_${entityId}`
const localDocsKey = (entityId: string) => `nexus_company_local_docs_${entityId}`
const issuerKey = (entityId: string) => `nexus_company_issuer_${entityId}`
const schemaKey = (entityId: string) => `nexus_company_schema_${entityId}`

export const companyLocalStore = {
  // --- Clients (strictly scoped per company entityId) ---
  getClients(entityId: string): InvoiceClient[] {
    try {
      const raw = localStorage.getItem(clientsKey(entityId))
      if (!raw) return []
      const parsed = JSON.parse(raw) as InvoiceClient[]
      return Array.isArray(parsed) ? parsed : []
    } catch {
      return []
    }
  },

  saveClients(entityId: string, clients: InvoiceClient[]): void {
    try {
      localStorage.setItem(clientsKey(entityId), JSON.stringify(clients))
    } catch {
      // ignore quota error
    }
  },

  upsertClient(entityId: string, client: InvoiceClient): InvoiceClient[] {
    const existing = this.getClients(entityId)
    const idx = existing.findIndex((c) => c.id === client.id)
    const next =
      idx >= 0
        ? existing.map((c) => (c.id === client.id ? client : c))
        : [client, ...existing]
    this.saveClients(entityId, next)
    return next
  },

  deleteClient(entityId: string, clientId: string): InvoiceClient[] {
    const next = this.getClients(entityId).filter((c) => c.id !== clientId)
    this.saveClients(entityId, next)
    return next
  },

  // --- Local pending documents (fallback when Nextcloud is unavailable) ---
  getLocalDocs(entityId: string): LocalPendingDocument[] {
    try {
      const raw = localStorage.getItem(localDocsKey(entityId))
      if (!raw) return []
      const parsed = JSON.parse(raw) as LocalPendingDocument[]
      return Array.isArray(parsed) ? parsed : []
    } catch {
      return []
    }
  },

  saveLocalDocs(entityId: string, docs: LocalPendingDocument[]): void {
    try {
      localStorage.setItem(localDocsKey(entityId), JSON.stringify(docs))
    } catch {
      // ignore quota error
    }
  },

  addLocalDoc(entityId: string, doc: LocalPendingDocument): LocalPendingDocument[] {
    const existing = this.getLocalDocs(entityId).filter((d) => d.name !== doc.name)
    const next = [doc, ...existing]
    this.saveLocalDocs(entityId, next)
    return next
  },

  removeLocalDoc(entityId: string, nameOrId: string): LocalPendingDocument[] {
    const next = this.getLocalDocs(entityId).filter(
      (d) => d.name !== nameOrId && d.id !== nameOrId
    )
    this.saveLocalDocs(entityId, next)
    return next
  },

  // --- Issuer metadata per company ---
  getIssuer(entity: CompanyEntity): InvoiceIssuer {
    const fallback: InvoiceIssuer = {
      name: entity.name,
      legalForm: entity.type,
      capital: entity.capital ? String(entity.capital) : '',
      siren: '',
      tvaIntracom: '',
      rcs: '',
      address: '',
      iban: entity.revolutIban || '',
      email: '',
    }
    try {
      const raw = localStorage.getItem(issuerKey(entity.id))
      if (!raw) return fallback
      return { ...fallback, ...(JSON.parse(raw) as Partial<InvoiceIssuer>) }
    } catch {
      return fallback
    }
  },

  saveIssuer(entityId: string, issuer: InvoiceIssuer): void {
    try {
      localStorage.setItem(issuerKey(entityId), JSON.stringify(issuer))
    } catch {
      // ignore
    }
  },

  // --- Per-company interactive schema cache (offline fallback) ---
  getCompanySchema(
    entityId: string
  ): { nodes: ArborescenceNode[]; edges: ArborescenceEdge[]; updatedAt?: string } | null {
    try {
      const raw = localStorage.getItem(schemaKey(entityId))
      if (!raw) return null
      const parsed = JSON.parse(raw) as {
        nodes?: ArborescenceNode[]
        edges?: ArborescenceEdge[]
        updatedAt?: string
      }
      if (Array.isArray(parsed.nodes) && Array.isArray(parsed.edges)) {
        return {
          nodes: parsed.nodes,
          edges: parsed.edges,
          updatedAt: parsed.updatedAt,
        }
      }
      return null
    } catch {
      return null
    }
  },

  saveCompanySchema(
    entityId: string,
    schema: { nodes: ArborescenceNode[]; edges: ArborescenceEdge[]; updatedAt?: string }
  ): void {
    try {
      localStorage.setItem(schemaKey(entityId), JSON.stringify(schema))
    } catch {
      // ignore quota error
    }
  },

  // --- Compute next invoice number for an entity ---
  nextInvoiceNumber(entityId: string, existingDocNames: string[]): string {
    const year = new Date().getFullYear()
    const prefix = `FAC-${year}-`
    const localNames = this.getLocalDocs(entityId).map((d) => d.name)
    const allNames = [...existingDocNames, ...localNames]

    let maxSeq = 0
    for (const name of allNames) {
      const match = name.match(new RegExp(`FAC-${year}-(\\d+)`, 'i'))
      if (match) {
        const seq = Number.parseInt(match[1], 10)
        if (!Number.isNaN(seq) && seq > maxSeq) {
          maxSeq = seq
        }
      }
    }
    return `${prefix}${String(maxSeq + 1).padStart(3, '0')}`
  },
}
