"""Étape 5 : où le modèle se trompe, sur quoi il s'appuie, et prédictions agrégées pour le prototype.

Réutilise le modèle de src/03_modeles.py sans le modifier et sans nouveau réglage : mêmes variables,
même découpage, réglages retenus sur 2024 (outputs/reglages_2024.csv). Logements d'avant 1975 uniquement.

    a) Rappel et précision par sous-groupe, sur 2025 et 2026, au taux d'alerte de 15 % du parc et au
       nombre d'alertes de la règle équitable (modèle retenu, réentraîné sur 2021-2024).
    b) Importance par permutation sur la validation 2024 (modèles entraînés sur juillet 2021-2023),
       baisse de précision moyenne, 10 répétitions ; 15 plus forts coefficients de la régression logistique.
    c) Prédictions agrégées sur le test 2026 par commune × période de construction × énergie,
       cases de moins de 10 logements regroupées.

Usage, depuis la racine du dépôt (après src/03_modeles.py) :
    python src/05_analyse_erreurs.py

Sorties (agrégées, aucune prédiction par logement) :
    outputs/erreurs_sous_groupes.csv
    outputs/importance_variables.csv
    outputs/predictions_agregees.csv
    reports/figures/importance_variables.png
"""
import importlib.util
import os

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from sklearn.inspection import permutation_importance

OUTPUTS = "outputs"
FIGURE = "reports/figures/importance_variables.png"
GRAINE = 0
TAUX_ALERTE = 0.15
MIN_FG_FIABLE = 30      # sous-groupe « peu fiable » en dessous
MIN_CASE = 10           # effectif minimal d'une case publiée
CODE_RENNES = "35238"
AUTRES = "autres communes"

LIBELLES = {
    "type_batiment": "Type de logement",
    "periode_construction": "Période de construction",
    "annee_construction": "Année de construction",
    "surface_habitable_logement": "Surface habitable",
    "hauteur_sous_plafond": "Hauteur sous plafond",
    "energie_6": "Énergie de chauffage",
    "type_installation_chauffage": "Chauffage individuel ou collectif",
    "zone_climatique": "Zone climatique",
    "code_insee_ban": "Commune",
}
NOMS_MODELES = {"foret_aleatoire": "Forêt aléatoire", "regression_logistique": "Régression logistique"}


def charger_modeles():
    """Module src/03_modeles.py, chargé sans le modifier (son nom commence par un chiffre)."""
    spec = importlib.util.spec_from_file_location("modeles03", "src/03_modeles.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def reglages_retenus():
    """Meilleur réglage de chaque famille sur 2024, et famille retenue (comme dans src/03)."""
    r = pd.read_csv(os.path.join(OUTPUTS, "reglages_2024.csv"))
    meilleurs = r.loc[r.groupby("modele")["precision_moyenne_2024"].idxmax()]
    retenu = meilleurs.loc[meilleurs["precision_moyenne_2024"].idxmax(), "modele"]
    return dict(zip(meilleurs["modele"], meilleurs["reglage"])), retenu


def pipeline(m03, famille, reglage):
    return {(f, r): p for f, r, p in m03.candidats()}[(famille, reglage)]


def top_k(p, k):
    a = np.zeros(len(p), bool)
    a[np.argsort(-p, kind="stable")[:k]] = True
    return a


def sous_groupes(t):
    """Variable de sous-groupe -> modalité de chaque logement."""
    return {
        "type_batiment": t["type_batiment"],
        "energie_6": t["energie_6"],
        "periode_construction": t["periode_construction"],
        "surface": np.where(t["surface_habitable_logement"] < 40, "moins de 40 m²", "40 m² et plus"),
        "commune": np.where(t["code_insee_ban"] == CODE_RENNES, "Rennes", "reste du département"),
    }


def erreurs(m03, d, reglages, retenu, courbe, metriques):
    x = m03.NUMERIQUES + m03.CATEGORIELLES
    pipe = pipeline(m03, retenu, reglages[retenu])
    entr = d[d["annee_dpe"] <= 2024]
    pipe.fit(entr[x], entr["a_risque"])
    lignes, probas = [], {}
    for annee in (2025, 2026):
        t = d[d["annee_dpe"] == annee]
        y = t["a_risque"].to_numpy()
        p = pipe.predict_proba(t[x])[:, 1]
        probas[annee] = p
        seuils = {"taux_15_pct": int(round(len(t) * TAUX_ALERTE)),
                  "alertes_regle_equitable": int(t["regle_equitable"].sum())}
        for seuil, k in seuils.items():
            alerte = top_k(p, k)
            rappel_global = y[alerte].sum() / y.sum()
            # Contrôle : mêmes chiffres globaux que src/03
            if seuil == "taux_15_pct":
                ref = courbe[(courbe["annee_test"] == annee) & (courbe["modele"] == retenu)
                             & np.isclose(courbe["part_parc_signale"], TAUX_ALERTE)].iloc[0]
                assert round(rappel_global, 4) == ref["rappel"], "écart avec courbe_alertes.csv"
            else:
                ref = metriques[(metriques["annee_test"] == annee) & (metriques["regle"] == "regle_equitable")
                                & (metriques["modele"] == retenu)].iloc[0]
                assert round(rappel_global, 4) == ref["rappel_modele"], "écart avec metriques.csv"
            for var, valeurs in sous_groupes(t).items():
                valeurs = np.asarray(valeurs)
                for modalite in sorted(pd.unique(valeurs)):
                    g = valeurs == modalite
                    n_fg, n_al = int(y[g].sum()), int(alerte[g].sum())
                    trouves = int((y & alerte)[g].sum()) if y.dtype == bool else int(((y == 1) & alerte)[g].sum())
                    rappel = trouves / n_fg if n_fg else np.nan
                    lignes.append({
                        "annee_test": annee, "seuil": seuil, "alertes_total": k, "variable": var,
                        "sous_groupe": modalite, "n_logements": int(g.sum()), "n_fg": n_fg,
                        "alertes": n_al, "fg_trouves": trouves,
                        "rappel": rappel, "precision": trouves / n_al if n_al else np.nan,
                        "rappel_global": rappel_global, "ecart_rappel_global": rappel - rappel_global,
                        "peu_fiable": n_fg < MIN_FG_FIABLE,
                    })
    res = pd.DataFrame(lignes)
    cols = ["rappel", "precision", "rappel_global", "ecart_rappel_global"]
    res[cols] = res[cols].round(4)
    res.to_csv(os.path.join(OUTPUTS, "erreurs_sous_groupes.csv"), index=False)
    return res, probas


def importance(m03, d, reglages):
    """Permutation sur la validation 2024, modèles entraînés sur juillet 2021-2023."""
    x = m03.NUMERIQUES + m03.CATEGORIELLES
    entr, val = d[d["annee_dpe"] <= 2023], d[d["annee_dpe"] == 2024]
    lignes = []
    for famille, reglage in reglages.items():
        pipe = pipeline(m03, famille, reglage)
        pipe.fit(entr[x], entr["a_risque"])
        r = permutation_importance(pipe, val[x], val["a_risque"], scoring="average_precision",
                                   n_repeats=10, random_state=GRAINE, n_jobs=-1)
        ordre = np.argsort(-r.importances_mean)
        for rang, i in enumerate(ordre, 1):
            lignes.append({"mesure": "permutation_baisse_precision_moyenne", "modele": famille,
                           "variable": x[i], "libelle": LIBELLES[x[i]], "modalite": "",
                           "valeur": r.importances_mean[i], "ecart_type": r.importances_std[i], "rang": rang})
        if famille == "regression_logistique":
            noms = pipe.named_steps["prep"].get_feature_names_out()
            coefs = pipe.named_steps["modele"].coef_[0]
            for rang, i in enumerate(np.argsort(-np.abs(coefs))[:15], 1):
                bloc, nom = noms[i].split("__", 1)
                if bloc == "num":
                    variable = nom.replace("missingindicator_", "")
                    modalite = "valeur manquante" if nom.startswith("missingindicator_") else "valeur (standardisée)"
                else:
                    variable = next(v for v in m03.CATEGORIELLES if nom.startswith(v + "_"))
                    modalite = nom[len(variable) + 1:]
                    modalite = "modalités peu fréquentes" if modalite == "infrequent_sklearn" else modalite
                lignes.append({"mesure": "coefficient_regression_logistique", "modele": famille,
                               "variable": variable, "libelle": LIBELLES[variable], "modalite": modalite,
                               "valeur": coefs[i], "ecart_type": np.nan, "rang": rang})
    res = pd.DataFrame(lignes)
    # Lecture par variable : mesure, modèle, puis variable d'origine dans l'ordre du rang de permutation
    res["valeur"] = res["valeur"].round(5)
    res["ecart_type"] = res["ecart_type"].round(5)
    res.to_csv(os.path.join(OUTPUTS, "importance_variables.csv"), index=False)
    return res


def figure_importance(res):
    perm = res[res["mesure"] == "permutation_baisse_precision_moyenne"]
    fig, axes = plt.subplots(1, 2, figsize=(12, 5), sharex=False)
    for ax, famille in zip(axes, ["foret_aleatoire", "regression_logistique"]):
        t = perm[perm["modele"] == famille].sort_values("valeur")
        ax.barh(t["libelle"], t["valeur"], xerr=t["ecart_type"], color="#2980b9", ecolor="#555")
        ax.set_title(NOMS_MODELES[famille], fontsize=11, fontweight="bold")
        ax.axvline(0, color="black", linewidth=0.8)
        ax.grid(axis="x", linestyle=":", alpha=0.6)
    fig.suptitle("Sur quoi le modèle s'appuie : importance par permutation sur la validation 2024\n"
                 "(logements d'avant 1975, 10 répétitions)", fontsize=12, fontweight="bold")
    fig.supxlabel("Baisse de la précision moyenne quand la variable est mélangée", fontsize=10)
    plt.tight_layout()
    os.makedirs(os.path.dirname(FIGURE), exist_ok=True)
    plt.savefig(FIGURE, dpi=200)


def predictions_agregees(d, p2026):
    t = d[d["annee_dpe"] == 2026].copy()
    t["score"] = p2026
    t["alerte"] = top_k(p2026, int(round(len(t) * TAUX_ALERTE)))
    cle = ["periode_construction", "energie_6"]
    g = t.groupby(["code_insee_ban"] + cle).agg(n_logements=("a_risque", "size"), n_fg=("a_risque", "sum"),
                                                somme_score=("score", "sum"), alertes=("alerte", "sum")).reset_index()
    petites = g["n_logements"] < MIN_CASE
    g.loc[petites, "code_insee_ban"] = AUTRES
    g = g.groupby(["code_insee_ban"] + cle, as_index=False)[["n_logements", "n_fg", "somme_score", "alertes"]].sum()
    # Si une case « autres communes » reste sous le seuil, elle rejoint la case « autres communes »
    # de la même période et de l'énergie « autres », dont le libellé cite les énergies ajoutées
    reste = (g["code_insee_ban"] == AUTRES) & (g["n_logements"] < MIN_CASE)
    for periode, energies in g[reste].groupby("periode_construction")["energie_6"]:
        libelle = "autres (dont " + ", ".join(sorted(energies)) + ")"
        g.loc[reste & (g["periode_construction"] == periode), "energie_6"] = libelle
        g.loc[(g["code_insee_ban"] == AUTRES) & (g["periode_construction"] == periode)
              & (g["energie_6"] == "autres"), "energie_6"] = libelle
    g = g.groupby(["code_insee_ban"] + cle, as_index=False)[["n_logements", "n_fg", "somme_score", "alertes"]].sum()
    g["score_moyen"] = (g["somme_score"] / g["n_logements"]).round(4)
    g = g.drop(columns="somme_score").rename(columns={"code_insee_ban": "commune"})
    g = g.sort_values(["commune", "periode_construction", "energie_6"]).reset_index(drop=True)
    assert g["n_logements"].min() >= MIN_CASE, "une case compte moins de 10 logements"
    assert g["n_logements"].sum() == len(t) and g["alertes"].sum() == t["alerte"].sum()
    g.to_csv(os.path.join(OUTPUTS, "predictions_agregees.csv"), index=False)
    return g


def main():
    m03 = charger_modeles()
    d = m03.charger()
    for nom, a in m03.regles(d).items():
        d[nom] = a
    reglages, retenu = reglages_retenus()
    courbe = pd.read_csv(os.path.join(OUTPUTS, "courbe_alertes.csv"))
    metriques = pd.read_csv(os.path.join(OUTPUTS, "metriques.csv"))

    print(f"a) Erreurs par sous-groupe (modèle retenu : {retenu}, {reglages[retenu]})")
    err, probas = erreurs(m03, d, reglages, retenu, courbe, metriques)
    bas = err[(err["ecart_rappel_global"] < -0.10)].sort_values("ecart_rappel_global")
    print("Sous-groupes à plus de 10 points sous le rappel global :")
    print(bas[["annee_test", "seuil", "variable", "sous_groupe", "n_logements", "n_fg", "rappel",
               "rappel_global", "ecart_rappel_global", "peu_fiable"]].to_string(index=False))

    print("\nb) Importance des variables (validation 2024)")
    imp = importance(m03, d, reglages)
    figure_importance(imp)
    for famille in reglages:
        t = imp[(imp["mesure"] == "permutation_baisse_precision_moyenne") & (imp["modele"] == famille)]
        print(famille); print(t[["rang", "libelle", "valeur", "ecart_type"]].head(8).to_string(index=False))
    print(imp[imp["mesure"] == "coefficient_regression_logistique"][["rang", "variable", "modalite", "valeur"]]
          .to_string(index=False))

    print("\nc) Prédictions agrégées (test 2026)")
    agg = predictions_agregees(d, probas[2026])
    print(f"{len(agg)} lignes, plus petit effectif : {agg['n_logements'].min()} logements, "
          f"{(agg['commune'] == AUTRES).sum()} lignes « {AUTRES} »")


if __name__ == "__main__":
    main()
