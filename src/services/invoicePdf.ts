import { jsPDF } from 'jspdf'
import type { InvoiceDraft, InvoiceLine, InvoiceTotals } from '../types/invoice'

export function calculateInvoiceTotals(lines: InvoiceLine[]): InvoiceTotals {
  const byRate = new Map<number, number>()
  let totalHT = 0

  for (const line of lines) {
    const qty = Number(line.quantity) || 0
    const pu = Number(line.unitPriceHT) || 0
    const lineHT = Math.round(qty * pu * 100) / 100
    totalHT += lineHT
    const rate = Number(line.tvaRate) || 0
    byRate.set(rate, (byRate.get(rate) ?? 0) + lineHT)
  }

  const vatBreakdown = Array.from(byRate.entries())
    .sort((a, b) => b[0] - a[0])
    .map(([rate, base]) => {
      const tva = Math.round(base * (rate / 100) * 100) / 100
      return { rate, base: Math.round(base * 100) / 100, tva }
    })

  const totalTVA =
    Math.round(vatBreakdown.reduce((sum, v) => sum + v.tva, 0) * 100) / 100
  const totalTTC = Math.round((totalHT + totalTVA) * 100) / 100

  return {
    totalHT: Math.round(totalHT * 100) / 100,
    totalTVA,
    totalTTC,
    vatBreakdown,
  }
}

function fmtEur(value: number): string {
  // jsPDF default Helvetica does not render narrow no-break spaces cleanly; use standard spaces
  return (
    value
      .toFixed(2)
      .replace('.', ',')
      .replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' EUR'
  )
}

function fmtDateFr(iso: string): string {
  if (!iso || !iso.includes('-')) return iso
  const [y, m, d] = iso.split('-')
  return `${d}/${m}/${y}`
}

const NATURE_LABELS: Record<InvoiceDraft['nature'], string> = {
  services: 'Prestations de services',
  biens: 'Livraison de biens',
  mixte: 'Mixte (biens et services)',
}

export function generateInvoicePdfDoc(draft: InvoiceDraft): jsPDF {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' })
  const totals = calculateInvoiceTotals(draft.lines)
  const pageWidth = doc.internal.pageSize.getWidth()
  const margin = 16
  let y = 18

  // Top dark accent bar
  doc.setFillColor(17, 24, 39)
  doc.rect(0, 0, pageWidth, 6, 'F')

  // Issuer block (left)
  doc.setTextColor(17, 24, 39)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(16)
  doc.text(draft.issuer.name || 'Société émettrice', margin, y)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  doc.setTextColor(71, 85, 105)
  y += 6
  const issuerSub = [
    draft.issuer.legalForm,
    draft.issuer.capital ? `Capital ${draft.issuer.capital} EUR` : '',
  ]
    .filter(Boolean)
    .join(' - ')
  if (issuerSub) {
    doc.text(issuerSub, margin, y)
    y += 4.5
  }
  if (draft.issuer.address) {
    const addrLines = doc.splitTextToSize(draft.issuer.address, 82)
    doc.text(addrLines, margin, y)
    y += addrLines.length * 4.2
  }
  if (draft.issuer.siren) {
    doc.text(`SIREN : ${draft.issuer.siren}${draft.issuer.rcs ? ` - RCS ${draft.issuer.rcs}` : ''}`, margin, y)
    y += 4.2
  }
  if (draft.issuer.tvaIntracom) {
    doc.text(`TVA Intracom. : ${draft.issuer.tvaIntracom}`, margin, y)
    y += 4.2
  }
  if (draft.issuer.email) {
    doc.text(draft.issuer.email, margin, y)
  }

  // Invoice title & metadata (right)
  doc.setTextColor(17, 24, 39)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(20)
  doc.text('FACTURE', pageWidth - margin, 18, { align: 'right' })

  doc.setFontSize(10)
  doc.setTextColor(79, 70, 229)
  doc.text(`N° ${draft.number}`, pageWidth - margin, 25, { align: 'right' })

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  doc.setTextColor(71, 85, 105)
  doc.text(`Date d'émission : ${fmtDateFr(draft.date)}`, pageWidth - margin, 32, { align: 'right' })
  doc.text(`Échéance : ${fmtDateFr(draft.dueDate)}`, pageWidth - margin, 37, { align: 'right' })
  doc.text(`Nature : ${NATURE_LABELS[draft.nature]}`, pageWidth - margin, 42, { align: 'right' })

  // Client box
  const clientBoxY = Math.max(y + 10, 52)
  doc.setFillColor(248, 250, 252)
  doc.setDrawColor(226, 232, 240)
  doc.roundedRect(pageWidth - margin - 86, clientBoxY, 86, 34, 3, 3, 'FD')

  let cy = clientBoxY + 6
  const cx = pageWidth - margin - 81
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(8)
  doc.setTextColor(100, 116, 139)
  doc.text('FACTURÉ À', cx, cy)
  cy += 5
  doc.setFontSize(10.5)
  doc.setTextColor(15, 23, 42)
  doc.text(draft.client.name || 'Client', cx, cy)
  cy += 4.8
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8.5)
  doc.setTextColor(71, 85, 105)
  if (draft.client.contact) {
    doc.text(`Attn : ${draft.client.contact}`, cx, cy)
    cy += 4.2
  }
  const fullClientAddr = [
    draft.client.address,
    [draft.client.postalCode, draft.client.city].filter(Boolean).join(' '),
  ]
    .filter(Boolean)
    .join(', ')
  if (fullClientAddr) {
    const clLines = doc.splitTextToSize(fullClientAddr, 76)
    doc.text(clLines, cx, cy)
    cy += clLines.length * 4
  }
  if (draft.client.siren) {
    doc.text(
      `SIREN : ${draft.client.siren}${draft.client.tvaIntracom ? ` · TVA : ${draft.client.tvaIntracom}` : ''}`,
      cx,
      Math.min(cy, clientBoxY + 31)
    )
  }

  // Table header
  let tableY = clientBoxY + 44
  doc.setFillColor(17, 24, 39)
  doc.roundedRect(margin, tableY, pageWidth - margin * 2, 9, 2, 2, 'F')

  doc.setTextColor(255, 255, 255)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(8.5)
  doc.text('Désignation', margin + 3, tableY + 6)
  doc.text('Qté', margin + 104, tableY + 6, { align: 'right' })
  doc.text('PU HT', margin + 128, tableY + 6, { align: 'right' })
  doc.text('TVA', margin + 146, tableY + 6, { align: 'right' })
  doc.text('Total HT', pageWidth - margin - 3, tableY + 6, { align: 'right' })

  tableY += 13
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)

  for (let i = 0; i < draft.lines.length; i++) {
    const line = draft.lines[i]
    const lineHT = (Number(line.quantity) || 0) * (Number(line.unitPriceHT) || 0)
    const descLines = doc.splitTextToSize(line.description || '-', 88)
    const rowHeight = Math.max(8, descLines.length * 4.5 + 3)

    if (tableY + rowHeight > 240) {
      doc.addPage()
      tableY = 20
    }

    if (i % 2 === 1) {
      doc.setFillColor(248, 250, 252)
      doc.rect(margin, tableY - 4.5, pageWidth - margin * 2, rowHeight, 'F')
    }

    doc.setTextColor(15, 23, 42)
    doc.text(descLines, margin + 3, tableY)
    doc.text(String(line.quantity), margin + 104, tableY, { align: 'right' })
    doc.text(fmtEur(Number(line.unitPriceHT) || 0), margin + 128, tableY, { align: 'right' })
    doc.text(`${String(line.tvaRate).replace('.', ',')} %`, margin + 146, tableY, { align: 'right' })
    doc.setFont('helvetica', 'bold')
    doc.text(fmtEur(lineHT), pageWidth - margin - 3, tableY, { align: 'right' })
    doc.setFont('helvetica', 'normal')

    tableY += rowHeight
  }

  // Totals block
  const sumY = Math.min(Math.max(tableY + 8, 175), 235)
  const sumX = pageWidth - margin - 78
  doc.setDrawColor(226, 232, 240)
  doc.line(margin, sumY - 4, pageWidth - margin, sumY - 4)

  let ty = sumY + 2
  doc.setFontSize(9)
  doc.setTextColor(71, 85, 105)
  doc.text('Total HT', sumX, ty)
  doc.setTextColor(15, 23, 42)
  doc.setFont('helvetica', 'bold')
  doc.text(fmtEur(totals.totalHT), pageWidth - margin, ty, { align: 'right' })

  doc.setFont('helvetica', 'normal')
  for (const v of totals.vatBreakdown) {
    ty += 5.5
    doc.setTextColor(71, 85, 105)
    doc.text(`TVA ${String(v.rate).replace('.', ',')} % (sur ${fmtEur(v.base)})`, sumX, ty)
    doc.setTextColor(15, 23, 42)
    doc.text(fmtEur(v.tva), pageWidth - margin, ty, { align: 'right' })
  }

  ty += 7
  doc.setFillColor(17, 24, 39)
  doc.roundedRect(sumX - 4, ty - 5.5, 82, 10, 2, 2, 'F')
  doc.setTextColor(255, 255, 255)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(10.5)
  doc.text('TOTAL TTC', sumX, ty + 1)
  doc.text(fmtEur(totals.totalTTC), pageWidth - margin - 2, ty + 1, { align: 'right' })

  // Payment & Notes (left of totals)
  let ny = sumY + 2
  if (draft.issuer.iban) {
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(8.5)
    doc.setTextColor(15, 23, 42)
    doc.text('Coordonnées bancaires (virement)', margin, ny)
    ny += 4.5
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(71, 85, 105)
    doc.text(`IBAN : ${draft.issuer.iban}`, margin, ny)
    ny += 6
  }
  if (draft.notes.trim()) {
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(8.5)
    doc.setTextColor(15, 23, 42)
    doc.text('Notes', margin, ny)
    ny += 4.5
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(71, 85, 105)
    const noteLines = doc.splitTextToSize(draft.notes.trim(), 92)
    doc.text(noteLines, margin, ny)
  }

  // Legal mentions footer
  const footerY = 276
  doc.setDrawColor(226, 232, 240)
  doc.line(margin, footerY - 4, pageWidth - margin, footerY - 4)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(7.2)
  doc.setTextColor(100, 116, 139)
  const legalText =
    "Pénalités de retard : taux directeur BCE + 10 points. Indemnité forfaitaire pour frais de recouvrement : 40 EUR (art. L441-10 C. com.). Pas d'escompte pour paiement anticipé." +
    (draft.tvaDebits ? ' TVA acquittée sur les débits.' : '')
  const legalLines = doc.splitTextToSize(legalText, pageWidth - margin * 2)
  doc.text(legalLines, margin, footerY)

  return doc
}

export function buildInvoiceFilename(draft: InvoiceDraft): string {
  const safeClient = (draft.client.name || 'client')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 32)
  const safeNum = draft.number.replace(/[^a-zA-Z0-9_-]+/g, '-')
  return `${safeNum}_${safeClient || 'client'}.pdf`
}

export function generateInvoicePdfBlob(draft: InvoiceDraft): Blob {
  const doc = generateInvoicePdfDoc(draft)
  return doc.output('blob')
}

export function generateInvoicePdfDataUri(draft: InvoiceDraft): string {
  const doc = generateInvoicePdfDoc(draft)
  return doc.output('datauristring')
}

export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onloadend = () => {
      const res = typeof reader.result === 'string' ? reader.result : ''
      const base64 = res.includes(',') ? res.split(',')[1] : res
      resolve(base64)
    }
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}

export function base64ToPdfBlob(base64: string): Blob {
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return new Blob([bytes], { type: 'application/pdf' })
}

export function base64ToPdfFile(base64: string, filename: string): File {
  const blob = base64ToPdfBlob(base64)
  return new File([blob], filename, { type: 'application/pdf' })
}

export function downloadBase64Pdf(base64: string, filename: string): void {
  const blob = base64ToPdfBlob(base64)
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
