"""Étape 4 : chiffrage de cinq options pour 1 000 logements d'avant 1975, horizon 2027-2030.

Options :
    A    ne rien faire ;
    B    plan ciblé par le modèle, à 10 %, 15 % et 25 % du parc signalé, et au même nombre
         d'alertes que C et que C' (valeur du modèle) ;
    C    plan ciblé par la règle du sujet ;
    C'   plan ciblé par la règle équitable ;
    D    tout diagnostiquer.

Chaque F/G finit par être confronté à l'interdiction à la prochaine échéance de son bail
(renouvellement, reconduction ou départ). Avec la probabilité p que l'interdiction s'applique,
il est alors rénové :
    repéré     : p × (travaux - aides + loyers perdus planifiés) ;
    non repéré : p × (travaux × (1 + surcoût d'urgence) - aides + loyers perdus en urgence).
Les diagnostics sont certains ; l'outil et la conformité ne concernent que B.
La part des baux confrontés à l'interdiction avant 2030, q = 1 - 0,5 × (1 - r)^3, est seulement
indiquée : elle n'entre pas dans la comparaison des coûts.
Toutes les hypothèses sont dans params.yaml (bas / central / haut, avec leur statut et leur source).
La recommandation est l'option la moins chère pour le bailleur (le décideur).

Usage, depuis la racine du dépôt (après src/03_modeles.py) :
    python src/04_chiffrage.py

Entrées : params.yaml, data/processed/dpe_35_propre_cible2027.parquet,
          outputs/reglages_2024.csv, outputs/courbe_alertes.csv, outputs/metriques.csv
Sorties (agrégées, aucune donnée par logement) :
    outputs/options.csv              coût de chaque option par année, scénario et partie
    outputs/options_ecarts.csv       B - A et valeur du modèle (règle - B) : central, scénarios bas et haut,
                                     extrêmes de la sensibilité
    outputs/options_sensibilite.csv  effet de chaque paramètre de bas à haut sur chaque écart
    outputs/options_bascule_p.csv    valeurs de p où la meilleure option change
    outputs/options_taille_parc.csv  sensibilité à la taille du parc (paramètres au central, DPE de 2026)
    reports/figures/sensibilite_b_moins_a.png
"""
import importlib.util
import os

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
import yaml

PARAMS = "params.yaml"
OUTPUTS = "outputs"
FIGURE = "reports/figures/sensibilite_b_moins_a.png"
NIVEAUX_B = [0.10, 0.15, 0.25]
TYPES = ["appartement", "maison"]
PERIODES = ["avant 1948", "1948-1974"]
SCENARIOS = ["bas", "central", "haut"]
B_FIGURE = "B_15"
HORS_COUTS = {"rotation_locataires"}  # q est indiqué, pas utilisé dans les coûts


def charger_modeles():
    """Module src/03_modeles.py, chargé sans le modifier (son nom commence par un chiffre)."""
    spec = importlib.util.spec_from_file_location("modeles03", "src/03_modeles.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def probas_modele(m03, d):
    """Probabilités du modèle retenu sur 2024, réentraîné sur 2021-2024 (comme dans src/03)."""
    reglages = pd.read_csv(os.path.join(OUTPUTS, "reglages_2024.csv"))
    meilleurs = reglages.loc[reglages.groupby("modele")["precision_moyenne_2024"].idxmax()]
    retenu = meilleurs.loc[meilleurs["precision_moyenne_2024"].idxmax()]
    pipe = {(f, r): p for f, r, p in m03.candidats()}[(retenu["modele"], retenu["reglage"])]
    entr = d[d["annee_dpe"] <= 2024]
    x = m03.NUMERIQUES + m03.CATEGORIELLES
    pipe.fit(entr[x], entr["a_risque"])
    return retenu["modele"], {a: pipe.predict_proba(d[d["annee_dpe"] == a][x])[:, 1] for a in (2025, 2026)}


def top_k(p, k):
    a = np.zeros(len(p), bool)
    a[np.argsort(-p, kind="stable")[:k]] = True
    return a


def alertes_options(t, p, courbe, metriques, modele, annee):
    """Logements signalés par chaque option (booléens, ordre de t)."""
    n = len(t)
    y = t["a_risque"].to_numpy()
    opts = {"A": np.zeros(n, bool)}
    for niveau in NIVEAUX_B:
        k = int(round(n * niveau))
        a = top_k(p, k)
        # Contrôle : mêmes rappel et précision que outputs/courbe_alertes.csv
        ref = courbe[(courbe["annee_test"] == annee) & (courbe["modele"] == modele)
                     & np.isclose(courbe["part_parc_signale"], niveau)].iloc[0]
        assert int(ref["alertes"]) == k and round(y[a].sum() / y.sum(), 4) == ref["rappel"] \
            and round(y[a].sum() / k, 4) == ref["precision"], f"écart avec courbe_alertes.csv ({annee}, {niveau})"
        opts[f"B_{int(niveau * 100)}"] = a
    # B au même nombre d'alertes que chaque règle (valeur du modèle), contrôlé avec outputs/metriques.csv
    for regle, nom in [("regle_sujet", "C"), ("regle_equitable", "C_prime")]:
        k = int(t[regle].sum())
        a = top_k(p, k)
        ref = metriques[(metriques["annee_test"] == annee) & (metriques["regle"] == regle)
                        & (metriques["modele"] == modele)].iloc[0]
        assert int(ref["alertes"]) == k and int(ref["fg_trouves_modele"]) == int(y[a].sum()), \
            f"écart avec metriques.csv ({annee}, {regle})"
        opts[f"B_meme_alertes_{nom}"] = a
    opts["C"] = t["regle_sujet"].to_numpy()
    opts["C_prime"] = t["regle_equitable"].to_numpy()
    opts["D"] = np.ones(n, bool)
    return opts


def comptes(t, alerte, parc):
    """Effectifs agrégés, ramenés à un parc de `parc` logements."""
    f = parc / len(t)
    fg = t["a_risque"].to_numpy() == 1
    typ, per = t["type_batiment"].to_numpy(), t["periode_construction"].to_numpy()
    c = {"alertes": {ty: (alerte & (typ == ty)).sum() * f for ty in TYPES},
         "reperes": {}, "non_reperes": {}, "fg": fg.sum() * f}
    for ty in TYPES:
        for pe in PERIODES:
            case = (typ == ty) & (per == pe) & fg
            c["reperes"][(ty, pe)] = (case & alerte).sum() * f
            c["non_reperes"][(ty, pe)] = (case & ~alerte).sum() * f
    return c


def cout(c, th, cadre, surfaces, est_b, loyer_epoque=None):
    """Coûts d'une option pour un jeu de paramètres th (une valeur par paramètre)."""
    # q : part des baux confrontés à l'interdiction avant 2030, indiquée seulement (hors comparaison)
    q = 1 - (1 - cadre["part_baux_echeance_3_ans"]) * (1 - th["rotation_locataires"]) ** 3
    p = th["proba_interdiction"]
    aides, reno = th["aides_par_renovation"], th["cout_renovation"]
    diag = sum(c["alertes"][ty] * th[f"cout_dpe_{ty}"] for ty in TYPES)
    planifie = urgence = collectivite = 0.0
    for (ty, pe), nb in c["reperes"].items():
        loyer = loyer_epoque[ty][pe] if loyer_epoque else th[f"loyer_{ty}"]
        perte_mois = surfaces[ty] * loyer
        planifie += nb * p * (reno - aides + perte_mois * th["mois_perdus_planifies"])
        nr = c["non_reperes"][(ty, pe)]
        urgence += nr * p * (reno * (1 + th["surcout_urgence"]) - aides + perte_mois * th["mois_perdus_urgence"])
        collectivite += (nb + nr) * p * aides
    ponctuel_b = recurrent_an = 0.0
    if est_b:
        ponctuel_b = (th["outil_jours_ponctuel"] * th["tarif_jour_outil"]
                      + th["conformite_jours_ponctuel"] * th["tarif_jour_conformite"])
        recurrent_an = (th["outil_jours_recurrent"] * th["tarif_jour_outil"]
                        + th["conformite_jours_recurrent"] * th["tarif_jour_conformite"])
    recurrent = recurrent_an * cadre["horizon_annees"]
    bailleur = diag + planifie + urgence + ponctuel_b + recurrent
    return {"q": q, "cout_diagnostics": diag, "travaux_loyers_planifies": planifie,
            "travaux_loyers_urgence": urgence, "outil_conformite_ponctuel": ponctuel_b,
            "bailleur_ponctuel": diag + planifie + urgence + ponctuel_b,
            "bailleur_recurrent_par_an": recurrent_an, "bailleur_recurrent_horizon": recurrent,
            "collectivite_ponctuel": collectivite, "locataires": 0.0,
            "cout_bailleur": bailleur, "cout_total": bailleur + collectivite}


def jeu(params, niveau, **remplacements):
    th = {k: v[niveau] for k, v in params["parametres"].items()}
    th.update(remplacements)
    return th


def bascules_p(couts_p0, couts_p1):
    """Changements de l'option la moins chère quand p va de 0 à 1 (coûts linéaires en p)."""
    noms = list(couts_p0)
    a = np.array([couts_p0[o] for o in noms])
    b = np.array([couts_p1[o] - couts_p0[o] for o in noms])
    grille = np.linspace(0, 1, 100001)
    meilleur = np.argmin(a[:, None] + b[:, None] * grille[None, :], axis=0)
    lignes = [{"p_debut": 0.0, "option_recommandee": noms[meilleur[0]]}]
    for i in np.flatnonzero(np.diff(meilleur)) + 1:
        j, k = meilleur[i - 1], meilleur[i]
        lignes.append({"p_debut": round((a[k] - a[j]) / (b[j] - b[k]), 4), "option_recommandee": noms[k]})
    return lignes


def main():
    params = yaml.safe_load(open(PARAMS, encoding="utf-8"))
    cadre, parc = params["cadre"], params["cadre"]["parc_logements"]
    m03 = charger_modeles()
    d = m03.charger()
    for nom, a in m03.regles(d).items():
        d[nom] = a
    fg_anc = d[d["a_risque"] == 1]
    surfaces = fg_anc.groupby("type_batiment")["surface_habitable_logement"].mean().to_dict()
    print("Surface moyenne des F/G d'avant 1975 :", {k: round(v, 1) for k, v in surfaces.items()})

    modele, probas = probas_modele(m03, d)
    courbe = pd.read_csv(os.path.join(OUTPUTS, "courbe_alertes.csv"))
    metriques = pd.read_csv(os.path.join(OUTPUTS, "metriques.csv"))
    print(f"Modèle des options B : {modele} (contrôlé avec courbe_alertes.csv et metriques.csv)")

    lignes, effectifs, alertes_par_annee = [], {}, {}
    for annee in (cadre["annee_centrale"], cadre["annee_comparaison"]):
        t = d[d["annee_dpe"] == annee]
        opts = alertes_options(t, probas[annee], courbe, metriques, modele, annee)
        alertes_par_annee[annee] = (t, opts)
        effectifs[annee] = {o: comptes(t, a, parc) for o, a in opts.items()}
        scen = [(s, jeu(params, s), None) for s in SCENARIOS]
        if annee == cadre["annee_centrale"]:
            scen.append(("central_loyer_par_epoque", jeu(params, "central"), params["sensibilite_loyer_epoque"]))
        for s, th, le in scen:
            for o, c in effectifs[annee].items():
                k = sum(c["alertes"].values())
                rep = sum(c["reperes"].values())
                ligne = {"annee": annee, "scenario": s, "option": o, "alertes": k,
                         "part_parc_signale": k / parc, "fg_parc": c["fg"], "fg_reperes": rep,
                         "fg_non_reperes": c["fg"] - rep, "rappel": rep / c["fg"],
                         "precision": rep / k if k else np.nan}
                ligne.update(cout(c, th, cadre, surfaces, o.startswith("B"), le))
                lignes.append(ligne)
    options = pd.DataFrame(lignes)
    cout_a = options[options["option"] == "A"].set_index(["annee", "scenario"])["cout_bailleur"]
    options["economie_vs_A"] = (cout_a.loc[list(zip(options["annee"], options["scenario"]))].to_numpy()
                                - options["cout_bailleur"])
    arrondi = {col: 0 for col in options.columns if col not in ("annee", "scenario", "option")}
    arrondi.update({"part_parc_signale": 4, "rappel": 4, "precision": 4, "q": 4,
                    "fg_parc": 1, "fg_reperes": 1, "fg_non_reperes": 1})
    options.round(arrondi).to_csv(os.path.join(OUTPUTS, "options.csv"), index=False)

    # Sensibilité : chaque paramètre de bas à haut, les autres au central (q n'entre pas dans les coûts)
    couts_sens = []
    for annee, e in effectifs.items():
        for nom_param, v in params["parametres"].items():
            if nom_param in HORS_COUTS:
                continue
            for niveau in ("bas", "haut"):
                th = jeu(params, "central", **{nom_param: v[niveau]})
                for o, c in e.items():
                    couts_sens.append({"annee": annee, "parametre": nom_param, "niveau": niveau,
                                       "valeur": v[niveau], "statut": v["statut"], "option": o,
                                       "cout_bailleur": cout(c, th, cadre, surfaces, o.startswith("B"))["cout_bailleur"]})
    couts_sens = pd.DataFrame(couts_sens)
    cle = ["annee", "parametre", "niveau", "valeur", "statut"]
    large = couts_sens.pivot_table(index=cle, columns="option", values="cout_bailleur").reset_index()

    # Écarts (coût pour le bailleur) : B - A, et valeur du modèle = règle - B
    comparaisons = [(b, "A") for b in effectifs[cadre["annee_centrale"]] if b.startswith("B")]
    comparaisons += [("C_prime", "B_meme_alertes_C_prime"), ("C", "B_meme_alertes_C")]
    comparaisons += [("C_prime", f"B_{int(n * 100)}") for n in NIVEAUX_B]
    cb = options.pivot_table(index=["annee", "scenario"], columns="option", values="cout_bailleur")
    sens, ecarts = [], []
    for x, y in comparaisons:
        nom = f"{x} - {y}"
        s = large[cle].copy()
        s["comparaison"], s["ecart"] = nom, large[x] - large[y]
        sens.append(s)
        for annee in effectifs:
            ec = cb.loc[annee, x] - cb.loc[annee, y]
            ss = s[s["annee"] == annee]["ecart"]
            ecarts.append({"annee": annee, "comparaison": nom, "central": ec["central"],
                           "scenario_bas": ec["bas"], "scenario_haut": ec["haut"],
                           "min_sensibilite": min(ss.min(), ec["central"]),
                           "max_sensibilite": max(ss.max(), ec["central"])})
    sens = pd.concat(sens, ignore_index=True)
    sens.round({"ecart": 0}).to_csv(os.path.join(OUTPUTS, "options_sensibilite.csv"), index=False)
    ecarts = pd.DataFrame(ecarts).round(0)
    ecarts.to_csv(os.path.join(OUTPUTS, "options_ecarts.csv"), index=False)

    # Valeurs de p où la meilleure option change (autres paramètres au scénario indiqué)
    bascule = []
    for annee in effectifs:
        for s in SCENARIOS:
            c0, c1 = ({o: cout(c, jeu(params, s, proba_interdiction=pv), cadre, surfaces,
                               o.startswith("B"))["cout_bailleur"] for o, c in effectifs[annee].items()}
                      for pv in (0.0, 1.0))
            for ligne in bascules_p(c0, c1):
                bascule.append({"annee": annee, "autres_parametres": s, **ligne})
    bascule = pd.DataFrame(bascule)
    bascule.to_csv(os.path.join(OUTPUTS, "options_bascule_p.csv"), index=False)

    a_central = cadre["annee_centrale"]
    figure_sensibilite(sens[(sens["annee"] == a_central) & (sens["comparaison"] == f"{B_FIGURE} - A")],
                       ecarts[(ecarts["annee"] == a_central) & (ecarts["comparaison"] == f"{B_FIGURE} - A")]["central"].iloc[0],
                       a_central)

    central = options[(options["annee"] == a_central) & (options["scenario"] == "central")]
    print("\nScénario central,", a_central)
    print(central[["option", "alertes", "fg_reperes", "fg_non_reperes", "cout_diagnostics",
                   "travaux_loyers_planifies", "travaux_loyers_urgence", "bailleur_recurrent_horizon",
                   "cout_bailleur", "economie_vs_A"]].round(0).to_string(index=False))
    print("\nÉcarts (coût pour le bailleur)")
    print(ecarts.to_string(index=False))
    print("\nMeilleure option selon p")
    print(bascule.to_string(index=False))

    taille = taille_parc(params, cadre, surfaces, *alertes_par_annee[a_central], a_central)
    print("\nSensibilité à la taille du parc (paramètres au central)")
    print(taille.to_string(index=False))


def taille_parc(params, cadre, surfaces, t, opts, annee):
    """Économie de B (15 %) et de D par rapport à A, et p où B devient moins cher que A, selon N.
    Seuls l'outil et la conformité ne dépendent pas de N : tout le reste est proportionnel au parc."""
    lignes = []
    for n in cadre["tailles_parc_sensibilite"]:
        c = {o: comptes(t, opts[o], n) for o in ("A", "B_15", "D")}

        def cout_bailleur(o, p):
            th = jeu(params, "central", proba_interdiction=p)
            return cout(c[o], th, cadre, surfaces, o.startswith("B"))["cout_bailleur"]

        central = {o: cout_bailleur(o, params["parametres"]["proba_interdiction"]["central"]) for o in c}
        # Coûts linéaires en p : B - A = a + b p, nul pour p = -a / b
        a = cout_bailleur("B_15", 0.0) - cout_bailleur("A", 0.0)
        b = (cout_bailleur("B_15", 1.0) - cout_bailleur("A", 1.0)) - a
        fixe = cout(c["B_15"], jeu(params, "central"), cadre, surfaces, True)
        lignes.append({"annee": annee, "parc_logements": n,
                       "economie_B_15_vs_A": round(central["A"] - central["B_15"]),
                       "economie_D_vs_A": round(central["A"] - central["D"]),
                       "p_B_15_moins_cher_que_A": round(-a / b, 4) if b < 0 else np.nan,
                       "cout_fixe_outil_conformite": round(fixe["outil_conformite_ponctuel"]
                                                           + fixe["bailleur_recurrent_horizon"])})
    res = pd.DataFrame(lignes)
    res.to_csv(os.path.join(OUTPUTS, "options_taille_parc.csv"), index=False)
    return res


def figure_sensibilite(s, centre, annee):
    t = s.pivot_table(index="parametre", columns="niveau", values="ecart")
    t["amplitude"] = (t["haut"] - t["bas"]).abs()
    t = t.sort_values("amplitude")
    fig, ax = plt.subplots(figsize=(9, 6))
    y = np.arange(len(t))
    ax.barh(y, t["bas"] - centre, left=centre, color="#2980b9", label="paramètre au bas")
    ax.barh(y, t["haut"] - centre, left=centre, color="#e67e22", alpha=0.85, label="paramètre au haut")
    ax.axvline(centre, color="black", linewidth=1)
    ax.axvline(0, color="#999", linewidth=1, linestyle=":")
    ax.set_yticks(y, t.index)
    ax.set_xlabel("B - A, coût pour le bailleur (€, parc de 1 000 logements d'avant 1975)")
    ax.set_title(f"Sensibilité de B - A (B à 15 % du parc signalé, DPE de {annee})\n"
                 "chaque paramètre de bas à haut, les autres au central", fontsize=11, fontweight="bold")
    ax.legend(loc="lower right")
    ax.xaxis.set_major_formatter(matplotlib.ticker.FuncFormatter(lambda v, _: f"{v / 1e6:.1f} M€"))
    plt.tight_layout()
    os.makedirs(os.path.dirname(FIGURE), exist_ok=True)
    plt.savefig(FIGURE, dpi=200)


if __name__ == "__main__":
    main()
