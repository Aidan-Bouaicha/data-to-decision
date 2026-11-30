"""Étapes 1.2 à 1.5 : nettoyage, cible 2027 (F/G) et contrôles.

Usage, depuis la racine du dépôt :
    python src/02_nettoyage_cible.py                       # dernier fichier brut de data/raw
    python src/02_nettoyage_cible.py --brut data/raw/dpe_35_raw_2026-11-30_15h56.parquet

Entrée : fichier brut produit par src/01_collecte.py.
Sorties :
    data/processed/dpe_35_propre_cible2027.parquet   (ignoré par Git, sans identifiant de DPE)
    outputs/journal_nettoyage.csv                    (lignes retirées à chaque étape)
    outputs/controles_cible_2027.csv                 (contrôles A et B par année de DPE)
    outputs/part_fg_ancien_par_annee.csv             (logements d'avant 1975)
    outputs/part_fg_ancien_par_energie.csv           (logements d'avant 1975)
    outputs/resume_cible_2027.csv                    (chiffres clés)

Méthode de la cible : a_risque = 1 si le logement est F ou G aux règles du 1er janvier 2027
(coefficient électricité 1,7). On part de l'énergie primaire enregistrée et on ne corrige que la
part électrique, avec le coefficient réellement utilisé lors du DPE (2,3 ou 1,9, déduit logement
par logement). Les seuils des logements de moins de 40 m² sont ceux de l'arrêté du 25 mars 2024.
"""
import argparse
import glob
import os

import numpy as np
import pandas as pd

# Seuils E/F de l'arrêté du 25 mars 2024 (surface de 8 à 40 m², interpolation linéaire)
S = list(range(8, 41))
CEP_E = [622, 574, 533, 503, 478, 456, 437, 421, 412, 404, 397, 390, 385, 380, 375, 371, 367,
         363, 360, 357, 354, 351, 349, 346, 344, 342, 340, 338, 337, 335, 333, 332, 330]
EGES_E = [90, 87, 84, 82, 81, 79, 78, 76, 76, 75, 75, 74, 74, 74, 73, 73, 73,
          73, 72, 72, 72, 72, 72, 72, 71, 71, 71, 71, 71, 71, 71, 71, 70]
COEF_2027 = 1.7
IDENTIFIANTS = ["numero_dpe", "numero_dpe_remplace", "numero_dpe_immeuble_associe"]


def nettoyer(df):
    journal = [{"etape": "Extraction brute", "retirees": 0, "restantes": len(df)}]

    def etape(d, garder, nom):
        avant = len(d)
        d = d[garder]
        journal.append({"etape": nom, "retirees": avant - len(d), "restantes": len(d)})
        return d

    d = df.drop(columns=["_score"], errors="ignore").copy()
    remplaces = set(d["numero_dpe_remplace"].dropna())
    d = etape(d, ~d["numero_dpe"].isin(remplaces), "Anciens DPE remplacés par un plus récent")
    d = etape(d, d["type_batiment"] != "immeuble", "DPE d'immeuble entier (la cible porte sur un logement)")
    d = etape(d, d["surface_habitable_logement"].notna(), "Surface du logement absente")
    d = etape(d, d["surface_habitable_logement"].between(9, 400), "Surface hors 9-400 m²")
    d = etape(d, d["hauteur_sous_plafond"].between(1.8, 6) | d["hauteur_sous_plafond"].isna(),
              "Hauteur sous plafond hors 1,8-6 m")
    d = etape(d, d["conso_5_usages_ep"] > 0, "Consommation nulle ou absente")
    d = etape(d, d["etiquette_dpe"].isin(list("ABCDEFG")), "Étiquette absente ou invalide")
    return d.copy(), pd.DataFrame(journal)


def regrouper_energie(e):
    e = str(e)
    if e.startswith("Électricité"):
        return "électricité"
    if e.startswith("Gaz naturel"):
        return "gaz"
    if e.startswith("Fioul"):
        return "fioul"
    if e.startswith("Bois"):
        return "bois"
    if e.startswith("Réseau de Chauffage"):
        return "réseau de chaleur"
    return "autres"


def cible_2027(d):
    date = pd.to_datetime(d["date_etablissement_dpe"])
    cols_ef = [f"conso_5_usages_ef_energie_n{i}" for i in (1, 2, 3)]
    ef_elec = sum(d[f"conso_5_usages_ef_energie_n{i}"].where(d[f"type_energie_n{i}"] == "Électricité", 0).fillna(0)
                  for i in (1, 2, 3))
    ef_autres = d[cols_ef].fillna(0).sum(axis=1) - ef_elec
    ep = d["conso_5_usages_ep"]
    cep_m2 = d["conso_5_usages_par_m2_ep"]
    ges_m2 = d["emission_ges_5_usages_par_m2"]

    # Seuils F/G (petites surfaces : arrêté du 25 mars 2024)
    surf = d["surface_habitable_logement"]
    petite = surf < 40
    seuil_cep = np.where(petite, np.interp(surf.clip(8, 40), S, CEP_E), 330)
    seuil_ges = np.where(petite, np.interp(surf.clip(8, 40), S, EGES_E), 70)

    # Coefficient électricité réellement utilisé dans le calcul enregistré (1,9 ou 2,3)
    ecart_19 = ((ef_elec * 1.9 + ef_autres) / ep - 1).abs()
    ecart_23 = ((ef_elec * 2.3 + ef_autres) / ep - 1).abs()
    coef_utilise = np.where(ecart_19 <= ecart_23, 1.9, 2.3)

    # Contrôle A : énergie primaire reconstruite / enregistrée (attendu proche de 1)
    ratio = (ef_elec * coef_utilise + ef_autres) / ep
    # Contrôle B : accord avec les étiquettes F/G enregistrées
    fg_base = d["etiquette_dpe"].isin(["F", "G"])
    accord = ((cep_m2 > seuil_cep) | (ges_m2 > seuil_ges)) == fg_base

    ep_m2_2027 = cep_m2 * (ep - ef_elec * (coef_utilise - COEF_2027)) / ep
    d["a_risque"] = ((ep_m2_2027 > seuil_cep) | (ges_m2 > seuil_ges)).astype(int)
    d["fg_etiquette_actuelle"] = fg_base.astype(int)

    elec_notable = ef_elec > 0.3 * (ef_elec + ef_autres)
    annee = date.dt.year
    controles = pd.DataFrame({
        "ratio_ep_median": ratio.groupby(annee).median(),
        "part_dpe_coef_1_9": pd.Series(coef_utilise == 1.9, index=d.index)[elec_notable].groupby(annee[elec_notable]).mean(),
        "accord_fg_moins_40m2": accord[petite].groupby(annee[petite]).mean(),
        "accord_fg_40m2_et_plus": accord[~petite].groupby(annee[~petite]).mean(),
        "accord_fg_global": accord.groupby(annee).mean(),
    }).round(4)
    controles.index.name = "annee_dpe"
    return d, controles, float(accord.mean()), annee


def main(brut, sortie_parquet, dossier_outputs):
    df = pd.read_parquet(brut)
    print(f"Fichier brut : {brut} ({len(df):,} lignes)")
    d, journal = nettoyer(df)
    d["energie_6"] = d["type_energie_principale_chauffage"].map(regrouper_energie)
    d["avant_1975"] = d["periode_construction"].isin(["avant 1948", "1948-1974"])
    d, controles, accord_global, annee = cible_2027(d)

    anc = d[d["avant_1975"]]
    p, n = anc["a_risque"].mean(), len(anc)
    ic = 1.96 * np.sqrt(p * (1 - p) / n)
    resume = pd.DataFrame([
        ("logements_apres_nettoyage", len(d)),
        ("logements_avant_1975", n),
        ("part_fg_ancien_etiquette_actuelle", round(anc["fg_etiquette_actuelle"].mean(), 4)),
        ("part_fg_ancien_regles_2027", round(p, 4)),
        ("ic95_bas", round(p - ic, 4)),
        ("ic95_haut", round(p + ic, 4)),
        ("accord_fg_global", round(accord_global, 4)),
    ], columns=["indicateur", "valeur"])
    par_annee = anc.groupby(annee[d["avant_1975"]]).agg(n=("a_risque", "size"), part_fg_2027=("a_risque", "mean")).round(4)
    par_annee.index.name = "annee_dpe"
    par_energie = anc.groupby("energie_6").agg(n=("a_risque", "size"), part_fg_2027=("a_risque", "mean")).round(4)

    os.makedirs(dossier_outputs, exist_ok=True)
    journal.to_csv(os.path.join(dossier_outputs, "journal_nettoyage.csv"), index=False)
    controles.to_csv(os.path.join(dossier_outputs, "controles_cible_2027.csv"))
    par_annee.to_csv(os.path.join(dossier_outputs, "part_fg_ancien_par_annee.csv"))
    par_energie.to_csv(os.path.join(dossier_outputs, "part_fg_ancien_par_energie.csv"))
    resume.to_csv(os.path.join(dossier_outputs, "resume_cible_2027.csv"), index=False)

    os.makedirs(os.path.dirname(sortie_parquet), exist_ok=True)
    d.drop(columns=IDENTIFIANTS).to_parquet(sortie_parquet, index=False)

    print(journal.to_string(index=False))
    print(controles.to_string())
    print(resume.to_string(index=False))
    print(f"Fichier nettoyé : {sortie_parquet} (sans identifiant de DPE)")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--brut", default=None, help="fichier brut ; par défaut le plus récent de data/raw")
    parser.add_argument("--sortie", default="data/processed/dpe_35_propre_cible2027.parquet")
    parser.add_argument("--outputs", default="outputs")
    args = parser.parse_args()
    brut = args.brut or sorted(glob.glob("data/raw/dpe_35_raw*.parquet"))[-1]
    main(brut, args.sortie, args.outputs)
