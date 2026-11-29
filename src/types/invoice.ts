import type { CompanyDocument } from './company'

export type InvoiceNature = 'services' | 'biens' | 'mixte'
export type VatRate = 20 | 10 | 5.5 | 2.1 | 0

export interface InvoiceClient {
  id: string
  entityId: string
  name: string
  contact?: string
  email?: string
  phone?: string
  siren: string
  tvaIntracom?: string
  address: string
  postalCode?: string
  city?: string
  syncStatus: 'synced' | 'local'
  updatedAt: string
}

export interface InvoiceIssuer {
  name: string
  legalForm: string
  capital: string
  siren: string
  tvaIntracom: string
  rcs: string
  address: string
  iban: string
  email: string
}

export interface InvoiceLine {
  id: string
  description: string
  quantity: number
  unitPriceHT: number
  tvaRate: VatRate
}

export interface InvoiceDraft {
  number: string
  date: string
  dueDate: string
  nature: InvoiceNature
  tvaDebits: boolean
  issuer: InvoiceIssuer
  client: InvoiceClient
  lines: InvoiceLine[]
  notes: string
}

export interface InvoiceTotals {
  totalHT: number
  totalTVA: number
  totalTTC: number
  vatBreakdown: { rate: number; base: number; tva: number }[]
}

export interface LocalPendingDocument extends CompanyDocument {
  storageStatus: 'local'
  pdfBase64: string
  invoiceNumber?: string
  clientName?: string
  createdAt: string
}
