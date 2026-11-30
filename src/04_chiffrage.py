"""Étape 4 : chiffrage financier du modèle contre les règles, à partir des métriques corrigées.

Reprend la formule du notebook d'exploration (Workshop 4), mais avec les taux mesurés par
src/03_modeles.py au lieu des anciens taux faux (13,7 % de F/G, rappels de 25,3 % et 56,8 %).

Principe, pour un parc type de 1 000 logements d'avant 1975 et le même nombre de diagnostics
que la règle : les F/G devront être rénovés tôt ou tard si l'interdiction de louer s'applique ;
la différence entre les deux plans vient des F/G ratés, découverts trop tard à la relocation
(loyers perdus), moins le coût de l'outil. p = probabilité que l'interdiction de 2028 s'applique.

Usage, depuis la racine du dépôt (après src/03_modeles.py) :
    python src/04_chiffrage.py

Entrée : outputs/metriques.csv (modèle retenu sur 2024)
Sorties :
    outputs/chiffrage.csv                           gain net par année × règle × p, et seuil p*
    reports/figures/gain_modele_vs_regle_dpe35.png  gain net selon p, règle équitable
"""
import os

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd

METRIQUES = "outputs/metriques.csv"
SORTIE = "outputs/chiffrage.csv"
FIGURE = "reports/figures/gain_modele_vs_regle_dpe35.png"

# Hypothèses financières du groupe (notebook d'exploration), à confirmer avec des devis locaux du 35
N_LOGEMENTS = 1000      # parc ancien type du bailleur
COUT_DIAG = 150         # prix d'un DPE (€)
SURFACE_MOY = 60        # surface moyenne d'un logement (m²)
LOYER_M2 = 14.21        # loyer mensuel hors charges (€/m²)
MOIS_PERDUS = 10        # mois de loyer perdus quand un F/G est découvert trop tard
COUT_OUTIL = 15000      # développement et maintenance annuelle de l'outil (€)
PERTE_LOYER = SURFACE_MOY * LOYER_M2 * MOIS_PERDUS  # 8 526 € par F/G raté
SCENARIOS_P = [0.0, 0.5, 1.0]


def chiffrer(m):
    lignes = []
    for _, r in m.iterrows():
        nb_fg = N_LOGEMENTS * r["taux_fg"]
        diags = N_LOGEMENTS * r["part_parc_signale"]
        rates_regle = nb_fg * (1 - r["rappel_regle"])
        rates_modele = nb_fg * (1 - r["rappel_modele"])
        sauves = rates_regle - rates_modele          # F/G trouvés en plus par le modèle
        p_seuil = COUT_OUTIL / (sauves * PERTE_LOYER) if sauves > 0 else np.nan
        for p in SCENARIOS_P:
            lignes.append({
                "annee_test": r["annee_test"], "regle": r["regle"], "modele": r["modele"],
                "proba_interdiction_2028": p,
                "fg_dans_parc": round(nb_fg, 1), "diagnostics": round(diags),
                "cout_diagnostics_eur": round(diags * COUT_DIAG),
                "fg_rates_regle": round(rates_regle, 1), "fg_rates_modele": round(rates_modele, 1),
                "fg_trouves_en_plus": round(sauves, 1),
                "loyers_perdus_regle_eur": round(p * rates_regle * PERTE_LOYER),
                "loyers_perdus_modele_eur": round(p * rates_modele * PERTE_LOYER),
                "gain_net_modele_eur": round(p * sauves * PERTE_LOYER - COUT_OUTIL),
                "seuil_rentabilite_p": round(p_seuil, 4),
            })
    return pd.DataFrame(lignes)


def figure(m):
    eq = m[m["regle"] == "regle_equitable"]
    p = np.linspace(0, 1, 101)
    fig, ax = plt.subplots(figsize=(8, 5))
    for (_, r), couleur in zip(eq.iterrows(), ["#2980b9", "#27ae60"]):
        sauves = N_LOGEMENTS * r["taux_fg"] * (r["rappel_modele"] - r["rappel_regle"])
        ax.plot(p * 100, (p * sauves * PERTE_LOYER - COUT_OUTIL) / 1000, color=couleur, linewidth=2.5,
                label=f"DPE de {r['annee_test']} : {sauves:.0f} F/G trouvés en plus")
    ax.axhline(0, color="black", linewidth=1)
    ax.set_title("Gain net du modèle face à la règle équitable\n"
                 "(parc de 1 000 logements d'avant 1975, même nombre de diagnostics, outil déduit)",
                 fontsize=11, fontweight="bold")
    ax.set_xlabel("Probabilité que l'interdiction de louer de 2028 s'applique (%)")
    ax.set_ylabel("Gain net (milliers d'€)")
    ax.grid(True, linestyle=":", alpha=0.6)
    ax.legend(loc="upper left")
    perte, outil = f"{PERTE_LOYER:,.0f}".replace(",", " "), f"{COUT_OUTIL:,}".replace(",", " ")
    fig.text(0.01, 0.01, f"Hypothèses : {perte} € de loyers perdus par F/G raté, outil {outil} €. "
             "Source des taux : outputs/metriques.csv", fontsize=8, color="#555")
    plt.tight_layout(rect=(0, 0.04, 1, 1))
    os.makedirs(os.path.dirname(FIGURE), exist_ok=True)
    plt.savefig(FIGURE, dpi=200)


def main():
    m = pd.read_csv(METRIQUES)
    m = m[m["modele_retenu_sur_2024"]]
    c = chiffrer(m)
    c.to_csv(SORTIE, index=False)
    figure(m)
    cols = ["annee_test", "regle", "proba_interdiction_2028", "diagnostics", "fg_trouves_en_plus",
            "gain_net_modele_eur", "seuil_rentabilite_p"]
    print(f"Perte de loyer par F/G raté : {PERTE_LOYER:,.0f} €")
    print(c[cols].to_string(index=False))
    print(f"Écrit : {SORTIE}, {FIGURE}")


if __name__ == "__main__":
    main()
