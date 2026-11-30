"""Étape 1.1 : collecte des DPE d'un département via l'API de l'ADEME.

Source : base « DPE Logements existants (depuis juillet 2021) », ADEME, Licence Ouverte 2.0.
Aucune colonne d'adresse ni de coordonnées n'est téléchargée (minimisation RGPD).

Usage, depuis la racine du dépôt :
    python src/01_collecte.py            # département 35 par défaut
    python src/01_collecte.py --dept 29

Sortie : data/raw/dpe_<DEPT>_raw_<AAAA-MM-JJ_HHhMM>.parquet (ignoré par Git).
Extraction de référence du projet : 30/11/2026 à 18h58 UTC, 239 760 lignes, 27 colonnes
(un premier extrait de 15h56, non conservé, donnait les mêmes chiffres de nettoyage).
"""
import argparse
import os
import time
from datetime import datetime, timezone

import pandas as pd
import requests

BASE = "https://data.ademe.fr/data-fair/api/v1/datasets/dpe03existant/lines"

COLS = [
    # identification et dédoublonnage (supprimés après nettoyage)
    "numero_dpe", "numero_dpe_remplace", "numero_dpe_immeuble_associe",
    "date_etablissement_dpe", "methode_application_dpe",
    # cible et contrôles
    "etiquette_dpe", "etiquette_ges",
    "conso_5_usages_ep", "conso_5_usages_par_m2_ep",
    "conso_5_usages_par_m2_ef", "emission_ges_5_usages_par_m2",
    # consommation par énergie (recalcul de la part électrique)
    "type_energie_n1", "conso_5_usages_ef_energie_n1",
    "type_energie_n2", "conso_5_usages_ef_energie_n2",
    "type_energie_n3", "conso_5_usages_ef_energie_n3",
    # variables du modèle
    "type_batiment", "annee_construction", "periode_construction",
    "surface_habitable_logement", "hauteur_sous_plafond",
    "type_energie_principale_chauffage", "type_installation_chauffage",
    "zone_climatique", "classe_altitude", "code_insee_ban",
]


def collecter(dept: str, dossier: str) -> str:
    params = {"qs": f'code_departement_ban:"{dept}"', "select": ",".join(COLS), "size": 10000}
    lignes, url, page = [], BASE, 0
    debut = datetime.now(timezone.utc)

    while url:
        for _ in range(3):  # 3 tentatives si l'API coupe
            try:
                r = requests.get(url, params=params if url == BASE else None, timeout=120)
                r.raise_for_status()
                break
            except requests.RequestException as e:
                print(f"Erreur page {page}, nouvel essai : {e}")
                time.sleep(10)
        else:
            raise RuntimeError("API injoignable après 3 essais")
        donnees = r.json()
        lignes += donnees["results"]
        url = donnees.get("next")
        page += 1
        print(f"Page {page} : {len(lignes):,} lignes")

    df = pd.DataFrame(lignes).drop(columns=["_score"], errors="ignore")
    os.makedirs(dossier, exist_ok=True)
    chemin = os.path.join(dossier, f"dpe_{dept}_raw_{debut:%Y-%m-%d_%Hh%M}.parquet")
    df.to_parquet(chemin, index=False)
    print(f"Extraction du {debut:%d/%m/%Y à %H:%M} UTC : {len(df):,} lignes, {df.shape[1]} colonnes")
    print(f"Fichier : {chemin}")
    return chemin


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--dept", default="35")
    parser.add_argument("--dossier", default="data/raw")
    args = parser.parse_args()
    collecter(args.dept, args.dossier)
