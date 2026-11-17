// Règles des factures : totaux par taux de TVA, statut, numérotation continue, export CII (EN 16931).
import { esc, todayISO, addDays } from "./format.js";

export const STATUTS = { brouillon: ["Brouillon", "info"], emise: ["Émise", "acc"], payee: ["Payée", "ok"], retard: ["En retard", "no"] };
export const statutDe = (f) => (f.statut === "emise" && f.echeance && f.echeance < todayISO() ? "retard" : f.statut);

export function totaux(f) {
  const parTaux = {};
  let ht = 0;
  for (const l of f.lignes || []) {
    const m = (+l.qte || 0) * (+l.pu || 0);
    ht += m;
    const t = +l.tva || 0;
    parTaux[t] = (parTaux[t] || 0) + m;
  }
  let tva = 0;
  for (const t in parTaux) tva += (parTaux[t] * t) / 100;
  return { ht, tva, ttc: ht + tva, parTaux };
}

export function facturesCA(factures) {
  const annee = todayISO().slice(0, 4);
  const total = factures.filter((f) => f.statut !== "brouillon" && (f.date || "").startsWith(annee)).reduce((s, f) => s + totaux(f).ht, 0);
  return { annee, total };
}

export function newInvoice(deal) {
  return {
    statut: "brouillon", date: todayISO(), echeance: addDays(todayISO(), 30), nature: "services", tvaDebits: false,
    clientNom: deal ? deal.entreprise : "", clientSiren: deal ? deal.siren || "" : "", clientAdresse: deal ? deal.adresse || "" : "", clientTva: "", dealId: deal ? deal.id || "" : "",
    lignes: [{ desc: deal ? "Licence Nexus" : "", qte: 1, pu: deal ? +deal.valeur || 0 : 0, tva: 20 }], notes: "",
  };
}

export function nextNumero(factures, dateISO) {
  const y = (dateISO || todayISO()).slice(0, 4);
  const max = factures.filter((f) => f.numero && f.numero.startsWith("FAC-" + y)).reduce((m, f) => Math.max(m, parseInt(f.numero.split("-")[2], 10) || 0), 0);
  return `FAC-${y}-${String(max + 1).padStart(4, "0")}`;
}

const amt = (n) => (Math.round(n * 100) / 100).toFixed(2);
const d102 = (iso) => (iso || "").replace(/-/g, "");

export function ciiXML(f, s = {}) {
  const t = totaux(f), xe = esc;
  const party = (tag, name, siren, tva, adr, cp, ville) => `<ram:${tag}><ram:Name>${xe(name)}</ram:Name>${siren ? `<ram:SpecifiedLegalOrganization><ram:ID schemeID="0002">${xe(siren)}</ram:ID></ram:SpecifiedLegalOrganization>` : ""}<ram:PostalTradeAddress>${cp ? `<ram:PostcodeCode>${xe(cp)}</ram:PostcodeCode>` : ""}${adr ? `<ram:LineOne>${xe(adr)}</ram:LineOne>` : ""}${ville ? `<ram:CityName>${xe(ville)}</ram:CityName>` : ""}<ram:CountryID>FR</ram:CountryID></ram:PostalTradeAddress>${tva ? `<ram:SpecifiedTaxRegistration><ram:ID schemeID="VA">${xe(tva)}</ram:ID></ram:SpecifiedTaxRegistration>` : ""}</ram:${tag}>`;
  const lines = (f.lignes || []).map((l, i) => `<ram:IncludedSupplyChainTradeLineItem><ram:AssociatedDocumentLineDocument><ram:LineID>${i + 1}</ram:LineID></ram:AssociatedDocumentLineDocument><ram:SpecifiedTradeProduct><ram:Name>${xe(l.desc)}</ram:Name></ram:SpecifiedTradeProduct><ram:SpecifiedLineTradeAgreement><ram:NetPriceProductTradePrice><ram:ChargeAmount>${amt(l.pu)}</ram:ChargeAmount></ram:NetPriceProductTradePrice></ram:SpecifiedLineTradeAgreement><ram:SpecifiedLineTradeDelivery><ram:BilledQuantity unitCode="C62">${l.qte}</ram:BilledQuantity></ram:SpecifiedLineTradeDelivery><ram:SpecifiedLineTradeSettlement><ram:ApplicableTradeTax><ram:TypeCode>VAT</ram:TypeCode><ram:CategoryCode>${+l.tva ? "S" : "E"}</ram:CategoryCode><ram:RateApplicablePercent>${l.tva}</ram:RateApplicablePercent></ram:ApplicableTradeTax><ram:SpecifiedTradeSettlementLineMonetarySummation><ram:LineTotalAmount>${amt(l.qte * l.pu)}</ram:LineTotalAmount></ram:SpecifiedTradeSettlementLineMonetarySummation></ram:SpecifiedLineTradeSettlement></ram:IncludedSupplyChainTradeLineItem>`).join("");
  const taxes = Object.keys(t.parTaux).map((k) => `<ram:ApplicableTradeTax><ram:CalculatedAmount>${amt((t.parTaux[k] * k) / 100)}</ram:CalculatedAmount><ram:TypeCode>VAT</ram:TypeCode>${+k ? "" : "<ram:ExemptionReason>Exonération</ram:ExemptionReason>"}<ram:BasisAmount>${amt(t.parTaux[k])}</ram:BasisAmount><ram:CategoryCode>${+k ? "S" : "E"}</ram:CategoryCode>${f.tvaDebits ? "<ram:DueDateTypeCode>5</ram:DueDateTypeCode>" : ""}<ram:RateApplicablePercent>${k}</ram:RateApplicablePercent></ram:ApplicableTradeTax>`).join("");
  const notes = ["Pénalités de retard : taux BCE + 10 points. Indemnité forfaitaire pour frais de recouvrement : 40 €. Pas d'escompte pour paiement anticipé.", f.notes].filter(Boolean).map((n) => `<ram:IncludedNote><ram:Content>${xe(n)}</ram:Content></ram:IncludedNote>`).join("");
  return `<?xml version="1.0" encoding="UTF-8"?>
<rsm:CrossIndustryInvoice xmlns:rsm="urn:un:unece:uncefact:data:standard:CrossIndustryInvoice:100" xmlns:ram="urn:un:unece:uncefact:data:standard:ReusableAggregateBusinessInformationEntity:100" xmlns:udt="urn:un:unece:uncefact:data:standard:UnqualifiedDataType:100" xmlns:qdt="urn:un:unece:uncefact:data:standard:QualifiedDataType:100">
<rsm:ExchangedDocumentContext><ram:GuidelineSpecifiedDocumentContextParameter><ram:ID>urn:cen.eu:en16931:2017</ram:ID></ram:GuidelineSpecifiedDocumentContextParameter></rsm:ExchangedDocumentContext>
<rsm:ExchangedDocument><ram:ID>${xe(f.numero)}</ram:ID><ram:TypeCode>380</ram:TypeCode><ram:IssueDateTime><udt:DateTimeString format="102">${d102(f.date)}</udt:DateTimeString></ram:IssueDateTime>${notes}</rsm:ExchangedDocument>
<rsm:SupplyChainTradeTransaction>${lines}
<ram:ApplicableHeaderTradeAgreement>${party("SellerTradeParty", s.raison, s.siren, s.tva, s.adresse, s.cp, s.ville)}${party("BuyerTradeParty", f.clientNom, f.clientSiren, f.clientTva, f.clientAdresse, "", "")}</ram:ApplicableHeaderTradeAgreement>
<ram:ApplicableHeaderTradeDelivery/>
<ram:ApplicableHeaderTradeSettlement><ram:InvoiceCurrencyCode>EUR</ram:InvoiceCurrencyCode>${s.iban ? `<ram:SpecifiedTradeSettlementPaymentMeans><ram:TypeCode>58</ram:TypeCode><ram:PayeePartyCreditorFinancialAccount><ram:IBANID>${xe(s.iban)}</ram:IBANID></ram:PayeePartyCreditorFinancialAccount></ram:SpecifiedTradeSettlementPaymentMeans>` : ""}${taxes}<ram:SpecifiedTradePaymentTerms><ram:DueDateDateTime><udt:DateTimeString format="102">${d102(f.echeance)}</udt:DateTimeString></ram:DueDateDateTime></ram:SpecifiedTradePaymentTerms><ram:SpecifiedTradeSettlementHeaderMonetarySummation><ram:LineTotalAmount>${amt(t.ht)}</ram:LineTotalAmount><ram:TaxBasisTotalAmount>${amt(t.ht)}</ram:TaxBasisTotalAmount><ram:TaxTotalAmount currencyID="EUR">${amt(t.tva)}</ram:TaxTotalAmount><ram:GrandTotalAmount>${amt(t.ttc)}</ram:GrandTotalAmount><ram:DuePayableAmount>${amt(t.ttc)}</ram:DuePayableAmount></ram:SpecifiedTradeSettlementHeaderMonetarySummation></ram:ApplicableHeaderTradeSettlement>
</rsm:SupplyChainTradeTransaction>
</rsm:CrossIndustryInvoice>`;
}
