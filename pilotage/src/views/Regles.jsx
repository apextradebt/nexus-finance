import E from "../engine.js";
import { eur } from "../lib/format.js";

const R = [
  ["Salaire du dirigeant", "ok", "Assimilé salarié (président ou DG de SAS). 600 h × SMIC brut par an valident 4 trimestres (" + eur(4 * E.P.HEURES_TRIMESTRE * E.P.SMIC_H) + "). Retraite de base maximale à partir de 1 PASS (" + eur(E.P.PASS) + ")."],
  ["Dividendes", "ok", "PFU 31,4 % depuis le 01/01/2026 (12,8 % IR + 18,6 % prélèvements sociaux), ou barème avec abattement de 40 %."],
  ["IS à taux réduit", "ok", "15 % jusqu'à 42 500 € de bénéfice si le CA est sous 10 M€ et le capital détenu à 75 % au moins par des personnes physiques, directement ou via des sociétés qui remplissent elles-mêmes ces conditions : vos deux holdings personnelles conviennent."],
  ["Deux associés à 50/50", "ok", "Salaires fixés librement par décision des associés ; dividendes toujours au prorata du capital, sauf actions de préférence prévues dans les statuts. Toute convention entre Nexus et la holding ou la SCI d'un associé est approuvée par l'autre."],
  ["Régime mère-fille", "ok", "5 % du capital au moins, détenu 2 ans : seuls 5 % des dividendes sont taxés à l'IS de la holding."],
  ["Intégration fiscale", "cond", "95 % du capital au moins. Impossible entre Nexus et vos holdings ; possible entre la holding de Remi et son horlogerie si elle la détient à 95 %."],
  ["Apport-cession", "ok", "Report d'imposition de la plus-value d'apport ; revente par la holding dans les 3 ans : réinvestir 60 % sous 2 ans."],
  ["Indemnités kilométriques", "cond", "Voiture personnelle, trajets professionnels réels, journal de bord, barème fiscal. Jamais en plus d'une voiture de fonction."],
  ["Voiture de fonction", "cond", "TVA non récupérable. Déduction plafonnée (30 000 € pour l'électrique). Usage privé = avantage en nature, avec abattement pour l'électrique."],
  ["Repas d'affaires", "cond", "Client ou prospect nommé et objet noté. Vos repas seuls ne sont pas déductibles."],
  ["Cadeaux clients", "cond", "TVA récupérable jusqu'à 73 € TTC par bénéficiaire et par an. Garder la liste des bénéficiaires."],
  ["Téléphone, ordinateur", "ok", "Achetés par la société et inscrits à l'actif. Usage privé raisonnable des outils numériques : pas d'avantage en nature."],
  ["Télétravail", "ok", "Allocation exonérée jusqu'à 2,70 € par jour, 59,40 € par mois (limite URSSAF)."],
  ["Loyer d'une SCI à Nexus", "cond", "Prix du marché, bail écrit, convention réglementée approuvée par les associés de Nexus."],
  ["Logement de fonction", "cond", "Avantage en nature égal au loyer de marché, soumis à cotisations et à l'IR."],
  ["Logement dans la SCI", "cond", "Loyer de marché payé par vous. Occupation gratuite par un associé : acte anormal de gestion."],
  ["Location meublée en SCI à l'IR", "no", "Au-delà de 10 % des recettes, la SCI devient imposable à l'IS."],
  ["Épargne salariale", "later", "Dès que Nexus a un salarié : intéressement sans IR s'il est placé sur le PEE, abondement jusqu'à 8 % du PASS."],
  ["CESU préfinancé", "later", "Ouvert à tous les salariés selon les mêmes règles, dans le plafond annuel. Réservé au dirigeant : avantage en nature."],
  ["Management fees", "cond", "Vraie prestation, contrat, prix de marché. Déconseillé pour vous : Nexus vous paie déjà pour la diriger."],
  ["Prêt entre sociétés", "no", "Seulement entre sociétés liées par le capital, avec convention et intérêts de marché. Nexus ne peut pas prêter à l'horlogerie de Remi."],
  ["Facture électronique", "ok", "Réception obligatoire depuis le 01/09/2026, émission pour les PME le 01/09/2027, via une plateforme agréée."],
];
const LAB = { ok: "Légal", cond: "Sous conditions", no: "Interdit", later: "Plus tard" };
const lien = (href, txt) => <a href={href} target="_blank" rel="noopener noreferrer">{txt}</a>;

export default function Regles() {
  return (
    <>
      <div className="title-row"><div><h1>Règles et limites</h1><p>Ce que le simulateur applique. Chiffres connus au 17/11/2026 : à revérifier chaque année et à faire valider par un expert-comptable avant d'agir.</p></div></div>
      <div className="panel">
        <div className="tbl-wrap"><table className="stack">
          <thead><tr><th>Sujet</th><th>Statut</th><th>Règle</th></tr></thead>
          <tbody>{R.map(([s, c, t]) => <tr key={s}><td data-l=""><b>{s}</b> <span className={"chip only-m " + c}>{LAB[c]}</span></td><td className="hide-m"><span className={"chip " + c}>{LAB[c]}</span></td><td className="long" data-l="">{t}</td></tr>)}</tbody>
        </table></div>
        <p className="note-s src" style={{ marginTop: 14 }}>
          Sources : {lien("https://bofip.impots.gouv.fr", "BOFiP")} · {lien("https://boss.gouv.fr", "BOSS (cotisations, avantages, frais)")} · {lien("https://www.impots.gouv.fr/professionnel/facturation-electronique", "impots.gouv.fr, facturation électronique")} · {lien("https://www.legifrance.gouv.fr", "Légifrance")}. Cotisations du dirigeant : taux moyens estimés (42 % patronal, 22 % salarial jusqu'à 1 PASS).
        </p>
      </div>
    </>
  );
}
