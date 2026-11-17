"""Construit Nexus-Budget-12-mois.xlsx : budget prévisionnel simple sur 12 mois (France), une seule feuille.

Lancer : python build_budget.py   puis recalc.ps1 (Excel) pour calculer les formules.
Chaque ligne est soit une dépense mensuelle (colonne « Par mois », × 12), soit une dépense unique
(montant directement dans « Sur 12 mois »).
"""
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side

import sys
OUT = sys.argv[1] if len(sys.argv) > 1 else "Nexus-Budget-12-mois.xlsx"
FONT = "Arial"
EUR = '#,##0 "€";-#,##0 "€";"-"'
PCT = '0%'
BLUE, GREY, NAVY, LIGHT = "0000FF", "777777", "1F2A44", "EEF1F6"


def f(bold=False, color="000000", size=10, italic=False):
    return Font(name=FONT, bold=bold, color=color, size=size, italic=italic)


def fill(c):
    return PatternFill("solid", start_color=c, end_color=c)


TOP = Border(top=Side(style="thin", color="000000"))
RIGHT = Alignment(horizontal="right")

wb = Workbook()
ws = wb.active
ws.title = "Budget 12 mois"
ws.sheet_view.showGridLines = False
for c, w in zip("ABCD", (52, 58, 16, 16)):
    ws.column_dimensions[c].width = w


def put(ref, value, font=None, fmt=None, fill_=None, align=None, border=None):
    cell = ws[ref]
    cell.value = value
    cell.font = font or f()
    if fmt:
        cell.number_format = fmt
    if fill_:
        cell.fill = fill_
    if align:
        cell.alignment = align
    if border:
        cell.border = border
    return cell


put("A1", "Nexus Intelligence — Budget prévisionnel sur 12 mois", f(True, NAVY, 16))
put("A2", "Montants en euros hors taxes (HT). Société et équipe en France.", f(italic=True, color="555555"))
put("A3", "Les chiffres en bleu sont modifiables, les totaux se recalculent.", f(italic=True, color=BLUE))

# Hypothèses (référencées par les formules) — placées en bas, adresses fixées ici
# Récapitulatif en haut, rempli après la construction du tableau
RECAP = 5
TABLE = 12

M, U, V2, CH = "mois", "unique", "v2", "charges"  # mensuelle / unique / total de la feuille v2 / charges sur ce total
SECTIONS = [
    ("Développement de la v2 (rémunération des fondateurs)", [
        ("Travail de développement sur 12 mois, 2 personnes", "Salaires bruts : heures × coût horaire, détail dans la feuille v2", V2, None),
        ("Charges patronales", "CHARGES", CH, None),
        ("Mutuelle, tickets restaurant, transport", "Pour les 2 fondateurs", M, 450),
    ]),
    ("Serveurs et hébergement (en France)", [
        ("Serveur principal", "OVHcloud, serveur dédié : API, PhoneP2C, Nexus B2B, site, modèle IA", M, 130),
        ("Serveur des robots de collecte de prix", "OVHcloud, serveur dédié séparé pour que les devis restent rapides", M, 90),
        ("Base de données MongoDB", "MongoDB Atlas, hébergée à Paris, avec sauvegardes", M, 420),
        ("Sauvegardes, sécurité, surveillance", "Stockage de sauvegarde, Cloudflare, alertes", M, 65),
        ("Ferme de téléphones : fibre pro + proxys fixes", "Une ligne pro et une adresse IP fixe par téléphone", M, 100),
        ("Calcul GPU pour entraîner les modèles", "Scaleway Paris, à l'heure (≈ 50 h par mois)", M, 40),
    ]),
    ("Logiciels et abonnements", [
        ("Outils de travail", "Google Workspace, GitHub, Canva / Notion", M, 58),
        ("Services utilisés par l'application", "Auth0 (connexion), Resend (emails), API d'identification", M, 65),
        ("Assistants IA de développement", "Abonnements pour les 2 fondateurs", M, 200),
    ]),
    ("Administratif et juridique", [
        ("Expert-comptable et fiches de paie", "Comptabilité, bilan, TVA, paie des 2 fondateurs", M, 310),
        ("Banque professionnelle", "Qonto ou équivalent", M, 29),
        ("Bureau", "2 places en coworking", M, 500),
        ("Téléphones professionnels", "2 lignes", M, 30),
        ("Assurance RC Pro + cyber", "Prime annuelle, payée une fois", U, 1500),
        ("Avocat pour la levée de fonds", "BSA AIR ou augmentation de capital, pacte d'associés", U, 5000),
        ("CGV / CGU, RGPD, dépôt de marque INPI", "Une fois", U, 1770),
        ("Frais de société", "Greffe, assemblée générale, CFE, noms de domaine", U, 960),
    ]),
    ("Commercial", [
        ("Déplacements clients", "Train, hôtel, partout en France", M, 400),
        ("Marketing", "LinkedIn, contenu, site", M, 400),
        ("Salons et événements", "VivaTech, salons du reconditionnement", U, 3000),
    ]),
    ("Matériel (achats uniques)", [
        ("2 ordinateurs portables", "Un par fondateur", U, 4000),
        ("Station de travail GPU", "Entraînement des modèles IA en local", U, 4000),
        ("Extension de la ferme de téléphones", "De 17 à 30 téléphones, chargeurs, hubs, Wi-Fi", U, 1700),
        ("Écrans, appareils de test, NAS de sauvegarde", "", U, 2500),
    ]),
]

for i, h in enumerate(["Poste", "Détail", "Par mois", "Sur 12 mois"]):
    c = ws.cell(row=TABLE, column=i + 1, value=h)
    c.font = f(True, "FFFFFF")
    c.fill = fill(NAVY)
    c.alignment = Alignment(horizontal="left" if i < 2 else "right")

# Lignes des hypothèses (placées sous le tableau) : on calcule leur position à l'avance
n_rows = sum(len(lines) + 3 for _, lines in SECTIONS)  # titre + lignes + sous-total + blanc
TOTALS = TABLE + 1 + n_rows
HYP = TOTALS + 6
RATE = f"$C${HYP + 1}"      # taux de charges patronales
CONT = f"$C${HYP + 2}"      # imprévus

r = TABLE + 1
subtotals = []
dev_row = None
for name, lines in SECTIONS:
    put(f"A{r}", name, f(True, NAVY, 11), fill_=fill(LIGHT))
    for c in "BCD":
        ws[f"{c}{r}"].fill = fill(LIGHT)
    r += 1
    first = r
    for label, detail, kind, amount in lines:
        put(f"A{r}", label)
        if kind == V2:
            put(f"B{r}", detail, f(color="555555"))
            put(f"C{r}", "voir feuille v2", f(italic=True, color=GREY), align=RIGHT)
            dev_row = r  # le lien vers le total de la feuille v2 est posé une fois celle-ci construite
        elif kind == CH:
            put(f"B{r}", f'="Environ "&ROUND({RATE}*100,0)&" % des salaires bruts"', f(color="555555"))
            put(f"C{r}", "voir feuille v2", f(italic=True, color=GREY), align=RIGHT)
            put(f"D{r}", f"=D{dev_row}*{RATE}", f(), EUR)
        elif kind == M:
            put(f"B{r}", detail, f(color="555555"))
            put(f"C{r}", amount, f(color=BLUE), EUR)
            put(f"D{r}", f"=C{r}*12", f(), EUR)
        else:
            put(f"B{r}", detail, f(color="555555"))
            put(f"C{r}", "paiement unique", f(italic=True, color=GREY), align=RIGHT)
            put(f"D{r}", amount, f(color=BLUE), EUR)
        r += 1
    last = r - 1
    put(f"A{r}", f"Sous-total {name.split(' (')[0].lower()}", f(True))
    put(f"C{r}", f"=SUM(C{first}:C{last})", f(True), EUR, border=TOP)
    put(f"D{r}", f"=SUM(D{first}:D{last})", f(True), EUR, border=TOP)
    subtotals.append(r)
    r += 2

assert r == TOTALS, (r, TOTALS)
sum_of = lambda c: "=" + "+".join(f"{c}{x}" for x in subtotals)
put(f"A{TOTALS}", "Total des dépenses", f(True, size=11))
put(f"C{TOTALS}", sum_of("C"), f(True), EUR, border=TOP)
put(f"D{TOTALS}", sum_of("D"), f(True), EUR, border=TOP)
put(f"A{TOTALS + 1}", "Imprévus", f())
put(f"B{TOTALS + 1}", f'=ROUND({CONT}*100,0)&" % du total, pour les écarts de prix et les dépenses non prévues"', f(color="555555"))
put(f"D{TOTALS + 1}", f"=D{TOTALS}*{CONT}", f(), EUR)
put(f"A{TOTALS + 2}", "Total sur 12 mois", f(True, NAVY, 12), fill_=fill(LIGHT))
put(f"B{TOTALS + 2}", None, fill_=fill(LIGHT))
put(f"C{TOTALS + 2}", None, fill_=fill(LIGHT))
put(f"D{TOTALS + 2}", f"=D{TOTALS}+D{TOTALS + 1}", f(True, NAVY, 12), EUR, fill(LIGHT), border=TOP)
put(f"A{TOTALS + 3}", "La colonne « Par mois » ne compte que les dépenses mensuelles ; le développement v2 et les paiements uniques sont seulement dans « Sur 12 mois ».",
    f(italic=True, color=GREY, size=9))

put(f"A{HYP}", "Hypothèses", f(True, NAVY, 11))
hyps = [
    ("Charges patronales, en % du salaire brut", 0.42, PCT, "Président / DG de SAS, à confirmer avec l'expert-comptable."),
    ("Imprévus, en % du total", 0.15, PCT, ""),
]
for k, (label, val, fmt, note) in enumerate(hyps, start=1):
    put(f"A{HYP + k}", label)
    put(f"B{HYP + k}", note, f(color="555555"))
    put(f"C{HYP + k}", val, f(color=BLUE), fmt)
notes = [
    "Tous les prix sont des estimations (octobre 2026), à confirmer par des devis.",
    "Les salaires bruts des fondateurs sont donnés par la feuille v2 (heures × coût horaire) ; les charges patronales sont ajoutées par-dessus.",
    "Non inclus : frais Stripe (proportionnels aux ventes), impôts sur les bénéfices, embauches.",
    "Aides possibles, non déduites : statut JEI (exonération d'une partie des charges), Bourse French Tech Bpifrance (jusqu'à 30 000 €), crédit d'impôt innovation.",
]
for k, text in enumerate(notes):
    put(f"A{HYP + 4 + k}", "• " + text, f(color="555555"))

# Récapitulatif en haut
put(f"A{RECAP}", "En résumé", f(True, NAVY, 12))
recap = [
    ("Besoin total sur 12 mois (imprévus compris)", f"=D{TOTALS + 2}", True),
    ("Dont développement de la v2 : salaires, charges et avantages", f"=D{subtotals[0]}", False),
    ("Dont fonctionnement : serveurs, logiciels, administratif, commercial, matériel", f"=D{TOTALS}-D{subtotals[0]}", False),
    ("Dont imprévus", f"=D{TOTALS + 1}", False),
    ("Montant à lever (arrondi à 10 000 €)", f"=ROUNDUP(D{TOTALS + 2},-4)", True),
]
for k, (label, formula, bold) in enumerate(recap, start=1):
    put(f"A{RECAP + k}", label, f(bold))
    put(f"D{RECAP + k}", formula, f(bold, NAVY if bold else "000000", 11 if bold else 10), EUR)
# le tableau commence juste après le récapitulatif
assert RECAP + len(recap) < TABLE

ws.sheet_properties.pageSetUpPr.fitToPage = True
ws.page_setup.orientation = "portrait"
ws.page_setup.fitToWidth = 1
ws.page_setup.fitToHeight = 0
budget_total_row = TOTALS + 2

# ============================================================ Feuille v2 : valeur du travail de développement
# Contenu fourni par l'utilisateur (heures et coûts horaires) ; « Développement des routes API » au tarif développeur.
from openpyxl.worksheet.datavalidation import DataValidation

ws = wb.create_sheet("v2")
ws.sheet_view.showGridLines = False
for c, w in zip("ABCD", (52, 32, 14, 16)):
    ws.column_dimensions[c].width = w
put("A1", "v2 — Travail de développement sur 12 mois", f(True, NAVY, 16))
put("A2", "Heures × coût horaire du profil : la v2 des 2 plateformes, puis le reste de l'année pour arriver à 1 an de travail pour 2.",
    f(italic=True, color="555555"))
put("A3", "Le total est repris dans la feuille « Budget 12 mois » comme salaires bruts. Les chiffres en bleu sont modifiables.",
    f(italic=True, color="555555"))

DEV, OPS, WEB = "Ingénieur développeur logiciel", "DevOps", "Web designer"
RATES = [(DEV, 80), (OPS, 90), (WEB, 70)]
for i, h in enumerate(["Profil", "Coût horaire"]):
    c = ws.cell(row=5, column=1 + i, value=h)
    c.font = f(True, "FFFFFF")
    c.fill = fill(NAVY)
    c.alignment = Alignment(horizontal="left" if i == 0 else "right")
for k, (role, rate) in enumerate(RATES, start=6):
    put(f"A{k}", role)
    put(f"B{k}", rate, f(color=BLUE), '#,##0 "€ / h"')
PROFILES = f"$A$6:$A${5 + len(RATES)}"
RATE_COL = f"$B$6:$B${5 + len(RATES)}"
profile_dv = DataValidation(type="list", formula1=f"={PROFILES}", allow_blank=False)
ws.add_data_validation(profile_dv)

FEATURES = [
    ("Design", [
        ("Création de la charte graphique", WEB, 35),
        ("Maquettes des applications", WEB, 20),
    ]),
    ("Conception et architecture", [
        ("Architecture B2B", DEV, 15),
        ("Conception et modélisation de la base de données", DEV, 25),
        ("Système d'authentification avancé", DEV, 15),
        ("Génération et gestion documentaire", DEV, 35),
        ("Étude de charge", OPS, 10),
        ("Dimensionnement des ressources", OPS, 10),
        ("Rédaction des user stories", DEV, 15),
        ("Réunions", DEV, 15),
    ]),
    ("API et tests", [
        ("Sécurisation des appels API", DEV, 10),
        ("Développement des routes API", DEV, 150),
        ("Rédaction des tests fonctionnels", DEV, 25),
        ("Rédaction des tests unitaires", DEV, 25),
    ]),
    ("Pages de la plateforme", [
        ("Page d'accueil", WEB, 20),
        ("Page devis", WEB, 25),
        ("Page de gestion", WEB, 20),
        ("Autres pages", WEB, 15),
        ("Sécurisation de la plateforme", DEV, 15),
        ("Page Market", WEB, 25),
    ]),
]
HEAD = 11
for i, h in enumerate(["Fonctionnalité", "Profil", "Heures", "Coût"]):
    c = ws.cell(row=HEAD, column=1 + i, value=h)
    c.font = f(True, "FFFFFF")
    c.fill = fill(NAVY)
    c.alignment = Alignment(horizontal="left" if i < 2 else "right")
r = HEAD + 1
v2_subtotals = []
for name, items in FEATURES:
    put(f"A{r}", name, f(True, NAVY, 11), fill_=fill(LIGHT))
    for c in "BCD":
        ws[f"{c}{r}"].fill = fill(LIGHT)
    r += 1
    first = r
    for label, role, hours in items:
        put(f"A{r}", label)
        put(f"B{r}", role, f(color=BLUE))
        profile_dv.add(f"B{r}")
        put(f"C{r}", hours, f(color=BLUE), '0" h"')
        put(f"D{r}", f"=C{r}*INDEX({RATE_COL},MATCH(B{r},{PROFILES},0))", f(), EUR)
        r += 1
    put(f"A{r}", f"Sous-total : {name}", f(True))
    put(f"C{r}", f"=SUM(C{first}:C{r - 1})", f(True), '0" h"', border=TOP)
    put(f"D{r}", f"=SUM(D{first}:D{r - 1})", f(True), EUR, border=TOP)
    v2_subtotals.append(r)
    r += 2

ONE = r
put(f"A{ONE}", "Total pour une plateforme", f(True, size=11))
put(f"C{ONE}", "=" + "+".join(f"C{x}" for x in v2_subtotals), f(True), '0" h"', border=TOP)
put(f"D{ONE}", "=" + "+".join(f"D{x}" for x in v2_subtotals), f(True), EUR, border=TOP)
put(f"A{ONE + 1}", "Soit en jours de travail (8 h par jour)")
put(f"C{ONE + 1}", f"=C{ONE}/8", f(), '0.0" j"')
put(f"A{ONE + 2}", "Nombre de plateformes")
put(f"B{ONE + 2}", "À refaire pour chaque plateforme", f(color="555555"))
put(f"C{ONE + 2}", 2, f(color=BLUE), "0")
TWO = ONE + 3
put(f"A{TWO}", "Total v2 pour toutes les plateformes", f(True, NAVY, 12), fill_=fill(LIGHT))
put(f"B{TWO}", None, fill_=fill(LIGHT))
put(f"C{TWO}", f"=C{ONE}*C{ONE + 2}", f(True, NAVY), '0" h"', fill(LIGHT), border=TOP)
put(f"D{TWO}", f"=D{ONE}*C{ONE + 2}", f(True, NAVY, 12), EUR, fill(LIGHT), border=TOP)
put(f"A{TWO + 1}", "Soit en jours de travail (8 h par jour)")
put(f"C{TWO + 1}", f"=C{TWO}/8", f(), '0.0" j"')

# ---- Reste de l'année : travail commun aux 2 plateformes, jusqu'à 1 an de travail pour 2 personnes
GOAL = TWO + 3
put(f"A{GOAL}", "Objectif : 1 an de travail", f(True, NAVY, 11))
put(f"A{GOAL + 1}", "Nombre de personnes")
put(f"C{GOAL + 1}", 2, f(color=BLUE), "0")
put(f"A{GOAL + 2}", "Heures de travail par personne sur l'année")
put(f"B{GOAL + 2}", "Durée légale : 1 607 h par an", f(color="555555"))
put(f"C{GOAL + 2}", 1607, f(color=BLUE), '#,##0" h"')
put(f"A{GOAL + 3}", "Heures à couvrir sur l'année", f(True))
put(f"C{GOAL + 3}", f"=C{GOAL + 1}*C{GOAL + 2}", f(True), '#,##0" h"', border=TOP)

REST = [
    ("Mise en production sur les serveurs en France", OPS, 80),
    ("Maintenance, corrections de bugs, mises à jour", DEV, 400),
    ("Nouvelles fonctionnalités selon les retours clients", DEV, 450),
    ("Agents de collecte de prix et ferme de téléphones", DEV, 300),
    ("Modèles IA : identification B2B et prévision des prix", DEV, 300),
    ("Supervision, sauvegardes, sécurité, performances", OPS, 150),
    ("Support et intégration des clients B2B", DEV, 200),
    ("Améliorations du design et de l'ergonomie", WEB, 150),
]
r = GOAL + 5
put(f"A{r}", "Reste de l'année (commun aux 2 plateformes)", f(True, NAVY, 11), fill_=fill(LIGHT))
for c in "BCD":
    ws[f"{c}{r}"].fill = fill(LIGHT)
r += 1
rest_first = r
for label, role, hours in REST:
    put(f"A{r}", label)
    put(f"B{r}", role, f(color=BLUE))
    profile_dv.add(f"B{r}")
    put(f"C{r}", hours, f(color=BLUE), '0" h"')
    put(f"D{r}", f"=C{r}*INDEX({RATE_COL},MATCH(B{r},{PROFILES},0))", f(), EUR)
    r += 1
# dernière ligne : les heures qui restent pour atteindre l'objectif (calculées)
put(f"A{r}", "Réunions, documentation, suivi de projet")
put(f"B{r}", DEV, f(color=BLUE))
profile_dv.add(f"B{r}")
put(f"C{r}", f"=MAX(0,C{GOAL + 3}-C{TWO}-SUM(C{rest_first}:C{r - 1}))", f(), '0" h"')
put(f"D{r}", f"=C{r}*INDEX({RATE_COL},MATCH(B{r},{PROFILES},0))", f(), EUR)
r += 1
put(f"A{r}", "Sous-total : reste de l'année", f(True))
put(f"C{r}", f"=SUM(C{rest_first}:C{r - 1})", f(True), '0" h"', border=TOP)
put(f"D{r}", f"=SUM(D{rest_first}:D{r - 1})", f(True), EUR, border=TOP)
rest_sub = r
put(f"A{r + 1}", "La dernière ligne se calcule seule : ce qui reste d'heures pour atteindre l'objectif.",
    f(italic=True, color=GREY, size=9))

YEAR = r + 3
put(f"A{YEAR}", "Total sur 12 mois (salaires bruts)", f(True, NAVY, 12), fill_=fill(LIGHT))
put(f"B{YEAR}", None, fill_=fill(LIGHT))
put(f"C{YEAR}", f"=C{TWO}+C{rest_sub}", f(True, NAVY), '#,##0" h"', fill(LIGHT), border=TOP)
put(f"D{YEAR}", f"=D{TWO}+D{rest_sub}", f(True, NAVY, 12), EUR, fill(LIGHT), border=TOP)
put(f"A{YEAR + 1}", "Soit par personne, salaire brut par mois")
put(f"D{YEAR + 1}", f"=D{YEAR}/C{GOAL + 1}/12", f(), EUR)
put(f"A{YEAR + 2}", "Écart avec l'objectif d'heures (0 = 1 an de travail pour 2)")
put(f"C{YEAR + 2}", f"=C{YEAR}-C{GOAL + 3}", f(), '#,##0" h";-#,##0" h";"0 h"')

ws.sheet_properties.pageSetUpPr.fitToPage = True
ws.page_setup.orientation = "portrait"
ws.page_setup.fitToWidth = 1
ws.page_setup.fitToHeight = 0

budget = wb["Budget 12 mois"]
budget[f"D{dev_row}"] = f"=v2!$D${YEAR}"
budget[f"D{dev_row}"].font = f(color="008000")
budget[f"D{dev_row}"].number_format = EUR

wb.save(OUT)
print("saved", OUT, "| budget total row:", budget_total_row, "| v2 year row:", YEAR)
