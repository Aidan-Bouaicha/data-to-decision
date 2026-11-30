"""Étape 3 : modèles contre règles métier, au même nombre d'alertes (partie 2 de l'hypothèse).

Hypothèse testée : au même nombre d'alertes, le modèle trouve au moins 10 points de rappel de plus
que la règle métier, sur les DPE de 2025 ET sur ceux de 2026 (logements d'avant 1975).

Usage, depuis la racine du dépôt (après src/02_nettoyage_cible.py) :
    python src/03_modeles.py

Entrée :
    data/processed/dpe_35_propre_cible2027.parquet
Sorties (agrégées, aucune prédiction par logement) :
    outputs/reglages_2024.csv       réglages testés sur 2024 (précision moyenne, rappel aux alertes des règles)
    outputs/metriques.csv           une ligne par année de test × règle × modèle
    outputs/courbe_alertes.csv      rappel et précision de 5 % à 30 % du parc signalé
    outputs/calibration.csv         probabilité moyenne prédite et part observée par décile
    outputs/verdict_partie2.csv     gain retenu et décision par année et par règle

Découpage dans le temps (aucun réglage sur 2025 ni 2026) :
    entraînement : DPE de juillet 2021 à 2023, validation : DPE de 2024 (choix des réglages et du modèle) ;
    puis réentraînement sur 2021-2024 et test une seule fois sur 2025 et une seule fois sur 2026.
"""
import os

import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestClassifier
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import average_precision_score, brier_score_loss
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

ENTREE = "data/processed/dpe_35_propre_cible2027.parquet"
OUTPUTS = "outputs"
GRAINE = 0
N_TIRAGES = 1000
SEUIL_GAIN = 0.10  # 10 points de rappel

# Variables connues sans DPE (CLAUDE.md) ; aucune consommation, émission, étiquette ni date
NUMERIQUES = ["annee_construction", "surface_habitable_logement", "hauteur_sous_plafond"]
CATEGORIELLES = ["type_batiment", "periode_construction", "energie_6",
                 "type_installation_chauffage", "zone_climatique", "code_insee_ban"]
ELEC, FIOUL = "électricité", "fioul"


def charger():
    d = pd.read_parquet(ENTREE)
    d = d[d["avant_1975"]].copy()
    d["annee_dpe"] = pd.to_datetime(d["date_etablissement_dpe"]).dt.year
    # Le chauffage collectif/individuel n'est renseigné que pour les appartements
    d["type_installation_chauffage"] = d["type_installation_chauffage"].fillna("sans objet (maison)")
    d["zone_climatique"] = d["zone_climatique"].fillna("inconnue")
    assert {ELEC, FIOUL} <= set(d["energie_6"]), "libellés d'énergie inattendus"
    return d


def regles(d):
    """Les deux règles de référence, en booléens (True = alerte)."""
    elec_fioul = d["energie_6"].isin([ELEC, FIOUL])
    # Construit avant 1970 : année connue < 1970 ; année manquante comptée avant 1970,
    # car toute la population est d'avant 1975 (période « avant 1948 » ou « 1948-1974 »)
    avant_1970 = d["annee_construction"].lt(1970) | (
        d["annee_construction"].isna() & d["periode_construction"].isin(["avant 1948", "1948-1974"]))
    return {
        "regle_sujet": (d["type_batiment"] == "appartement") & avant_1970 & elec_fioul,
        "regle_equitable": elec_fioul,  # tout logement d'avant 1975, maison ou appartement
    }


def preparation(mise_a_l_echelle):
    num = [("imputation", SimpleImputer(strategy="median", add_indicator=True))]
    if mise_a_l_echelle:
        num.append(("echelle", StandardScaler()))
    cat = OneHotEncoder(handle_unknown="infrequent_if_exist", min_frequency=30, sparse_output=False)
    return ColumnTransformer([("num", Pipeline(num), NUMERIQUES), ("cat", cat, CATEGORIELLES)])


def candidats():
    """Réglages testés sur 2024 uniquement."""
    for c in [0.01, 0.1, 1.0, 10.0]:
        yield "regression_logistique", f"C={c}", Pipeline([
            ("prep", preparation(True)),
            ("modele", LogisticRegression(C=c, max_iter=3000, random_state=GRAINE))])
    for feuille in [5, 20, 50]:
        for max_features in ["sqrt", 0.3]:
            yield "foret_aleatoire", f"min_samples_leaf={feuille}, max_features={max_features}", Pipeline([
                ("prep", preparation(False)),
                ("modele", RandomForestClassifier(n_estimators=300, min_samples_leaf=feuille,
                                                  max_features=max_features, n_jobs=-1,
                                                  random_state=GRAINE))])


def rappel_top_k(y, p, k):
    """Rappel et nombre de F/G trouvés en signalant les k logements les plus probables."""
    ordre = np.argsort(-p, kind="stable")[:k]
    trouves = int(y[ordre].sum())
    return trouves / y.sum(), trouves


def regler_sur_2024(d, alertes_2024):
    entr, val = d[d["annee_dpe"] <= 2023], d[d["annee_dpe"] == 2024]
    y_val = val["a_risque"].to_numpy()
    lignes = []
    for famille, reglage, pipe in candidats():
        pipe.fit(entr[NUMERIQUES + CATEGORIELLES], entr["a_risque"])
        p = pipe.predict_proba(val[NUMERIQUES + CATEGORIELLES])[:, 1]
        ligne = {"modele": famille, "reglage": reglage,
                 "precision_moyenne_2024": round(average_precision_score(y_val, p), 4)}
        for nom, k in alertes_2024.items():
            ligne[f"rappel_2024_{nom}"] = round(rappel_top_k(y_val, p, k)[0], 4)
        lignes.append(ligne)
        print(f"  {famille:22s} {reglage:40s} précision moyenne 2024 = {ligne['precision_moyenne_2024']:.4f}")
    return pd.DataFrame(lignes)


def metriques_annee(annee, y, p, alertes_regles, modele, retenu, rng):
    lignes = []
    n = len(y)
    for nom, alerte in alertes_regles.items():
        k = int(alerte.sum())
        trouves_regle = int(y[alerte].sum())
        rappel_modele, trouves_modele = rappel_top_k(y, p, k)
        rappel_regle = trouves_regle / y.sum()
        # IC 95 % du gain : tirages avec remise des logements de l'année, même k que la règle dans le tirage
        gains = np.empty(N_TIRAGES)
        for b in range(N_TIRAGES):
            i = rng.integers(0, n, n)
            yb, ab, pb = y[i], alerte[i], p[i]
            kb = int(ab.sum())
            gains[b] = rappel_top_k(yb, pb, kb)[0] - yb[ab].sum() / yb.sum()
        lignes.append({
            "annee_test": annee, "regle": nom, "modele": modele, "modele_retenu_sur_2024": retenu,
            "logements": n, "fg_reels": int(y.sum()), "taux_fg": round(y.mean(), 4),
            "alertes": k, "part_parc_signale": round(k / n, 4),
            "fg_trouves_regle": trouves_regle, "fg_trouves_modele": trouves_modele,
            "rappel_regle": round(rappel_regle, 4), "rappel_modele": round(rappel_modele, 4),
            "precision_regle": round(trouves_regle / k, 4), "precision_modele": round(trouves_modele / k, 4),
            "gain_rappel": round(rappel_modele - rappel_regle, 4),
            "gain_ic95_bas": round(np.percentile(gains, 2.5), 4),
            "gain_ic95_haut": round(np.percentile(gains, 97.5), 4),
        })
    return lignes


def courbe(annee, y, p, modele):
    n = len(y)
    lignes = []
    for pct in range(5, 31):
        k = int(round(n * pct / 100))
        rappel, trouves = rappel_top_k(y, p, k)
        lignes.append({"annee_test": annee, "modele": modele, "part_parc_signale": pct / 100,
                       "alertes": k, "fg_trouves": trouves, "rappel": round(rappel, 4),
                       "precision": round(trouves / k, 4)})
    return lignes


def calibration(annee, y, p, modele):
    deciles = pd.qcut(pd.Series(p).rank(method="first"), 10, labels=False) + 1
    t = pd.DataFrame({"decile": deciles, "y": y, "p": p}).groupby("decile").agg(
        logements=("y", "size"), proba_moyenne=("p", "mean"), part_fg_observee=("y", "mean"))
    t = t.reset_index()
    t.insert(0, "modele", modele)
    t.insert(0, "annee_test", annee)
    t["proba_moyenne_annee"] = p.mean()
    t["part_fg_annee"] = y.mean()
    t["brier"] = brier_score_loss(y, p)
    return t.round(4)


def main():
    os.makedirs(OUTPUTS, exist_ok=True)
    rng = np.random.default_rng(GRAINE)
    d = charger()
    d_regles = regles(d)
    for nom, a in d_regles.items():
        d[nom] = a

    print("1) Réglages sur 2024 (entraînement : juillet 2021 à 2023)")
    val = d[d["annee_dpe"] == 2024]
    alertes_2024 = {nom: int(val[nom].sum()) for nom in d_regles}
    reglages = regler_sur_2024(d, alertes_2024)
    reglages.to_csv(os.path.join(OUTPUTS, "reglages_2024.csv"), index=False)

    # Meilleur réglage de chaque famille, puis modèle retenu, d'après la précision moyenne sur 2024
    meilleurs = reglages.loc[reglages.groupby("modele")["precision_moyenne_2024"].idxmax()]
    retenu = meilleurs.loc[meilleurs["precision_moyenne_2024"].idxmax(), "modele"]
    print(meilleurs.to_string(index=False))
    print(f"Modèle retenu sur 2024 : {retenu}")

    print("2) Réentraînement sur 2021-2024, test une seule fois sur 2025 et sur 2026")
    entr = d[d["annee_dpe"] <= 2024]
    tous = {(f, r): pipe for f, r, pipe in candidats()}
    lignes_m, lignes_c, cal = [], [], []
    for _, m in meilleurs.iterrows():
        pipe = tous[(m["modele"], m["reglage"])]
        pipe.fit(entr[NUMERIQUES + CATEGORIELLES], entr["a_risque"])
        for annee in [2025, 2026]:
            t = d[d["annee_dpe"] == annee]
            y = t["a_risque"].to_numpy()
            p = pipe.predict_proba(t[NUMERIQUES + CATEGORIELLES])[:, 1]
            alertes = {nom: t[nom].to_numpy() for nom in d_regles}
            lignes_m += metriques_annee(annee, y, p, alertes, m["modele"], m["modele"] == retenu, rng)
            lignes_c += courbe(annee, y, p, m["modele"])
            cal.append(calibration(annee, y, p, m["modele"]))

    metriques = pd.DataFrame(lignes_m)
    metriques.to_csv(os.path.join(OUTPUTS, "metriques.csv"), index=False)
    pd.DataFrame(lignes_c).to_csv(os.path.join(OUTPUTS, "courbe_alertes.csv"), index=False)
    calib = pd.concat(cal, ignore_index=True)
    calib.to_csv(os.path.join(OUTPUTS, "calibration.csv"), index=False)

    # Verdict : modèle retenu sur 2024, gain d'au moins 10 points sur 2025 ET sur 2026
    r = metriques[metriques["modele_retenu_sur_2024"]].copy()
    r["gain_atteint"] = r["gain_rappel"] >= SEUIL_GAIN
    r["ic95_entierement_au_dessus"] = r["gain_ic95_bas"] >= SEUIL_GAIN
    verdict = r.groupby("regle").agg(
        gain_2025=("gain_rappel", lambda s: s[r.loc[s.index, "annee_test"] == 2025].iloc[0]),
        gain_2026=("gain_rappel", lambda s: s[r.loc[s.index, "annee_test"] == 2026].iloc[0]),
        confirme=("gain_atteint", "all"),
        confirme_avec_ic95=("ic95_entierement_au_dessus", "all")).reset_index()
    verdict.insert(1, "modele", retenu)
    verdict.to_csv(os.path.join(OUTPUTS, "verdict_partie2.csv"), index=False)

    print("\n3) Résumé (logements d'avant 1975, même nombre d'alertes que la règle)")
    cols = ["annee_test", "regle", "modele", "alertes", "fg_reels", "fg_trouves_regle", "fg_trouves_modele",
            "rappel_regle", "rappel_modele", "precision_regle", "precision_modele",
            "gain_rappel", "gain_ic95_bas", "gain_ic95_haut"]
    print(metriques[cols].to_string(index=False))
    print("\nCalibration (moyenne prédite contre part observée, score de Brier)")
    print(calib.groupby(["annee_test", "modele"])[["proba_moyenne_annee", "part_fg_annee", "brier"]]
          .first().to_string())
    print("\nVerdict partie 2 (modèle retenu sur 2024 : gain ≥ 10 points sur 2025 ET 2026)")
    print(verdict.to_string(index=False))


if __name__ == "__main__":
    main()
