# Priorisation des rénovations énergétiques (DPE F/G) — Ille-et-Vilaine (35)

Projet *Data to Decision* visant à aider un bailleur institutionnel (foncière ou SCPI résidentielle) à repérer ses logements anciens sans DPE à fort risque d'être classés **F ou G** aux règles du **1er janvier 2027**, afin de planifier les diagnostics et rénovations avant l'échéance légale de 2028.

## État au 30 novembre 2026

### Résultats validés
* **Données :** 239 760 DPE de l'Ille-et-Vilaine extraits le 30/11/2026, 232 758 logements après nettoyage, dont **108 302** construits avant 1975.
* **Cible 2027 validée :** l'énergie primaire reconstruite retrouve la valeur enregistrée (ratio médian de 1,0 pour chaque année de DPE) et l'étiquette F/G recalculée concorde avec l'étiquette enregistrée dans **99,9 %** des cas, petites surfaces comprises.
* **Part de F/G dans l'ancien aux règles de 2027 : 11,7 %** (IC 95 % : 11,5 à 11,9 %), contre 14,1 % avec les étiquettes actuelles. Le seuil de 20 % de l'hypothèse initiale est rejeté.
* **Chauffage le plus exposé :** le fioul, avec 50,5 % de F/G dans l'ancien, contre 10,1 % pour l'électricité, 9,5 % pour le gaz et 1,6 % pour les réseaux de chaleur.
* **Partie 2 confirmée : au même nombre d'alertes, le modèle trouve nettement plus de F/G que la règle métier, sur 2025 et sur 2026.** Modèle retenu sur 2024 : forêt aléatoire, entraînée sur les DPE de juillet 2021 à 2024 et testée une seule fois sur chaque année (logements d'avant 1975).
  * **Contre la règle équitable** (tout logement d'avant 1975 chauffé à l'électricité ou au fioul), qui est la comparaison de référence : **+21,3 points de rappel en 2025** (IC 95 % : 19,2 à 23,6 ; 9 882 alertes, rappel de 63,2 % à 84,5 %) et **+16,4 points en 2026** (IC 95 % : 14,1 à 18,9 ; 8 498 alertes, rappel de 65,8 % à 82,2 %). La borne basse de l'IC dépasse le seuil de 10 points les deux années.
  * **La règle du sujet fait moins bien que le hasard** (appartement construit avant 1970 chauffé à l'électricité ou au fioul) : sa précision est de 8,1 % en 2025 et 9,3 % en 2026, sous la part de F/G de l'année (11,0 % et 12,0 %). Le gain du modèle face à elle (+44,9 points en 2025, +41,1 points en 2026) vient donc en grande partie de la faiblesse de la règle et ne doit pas être mis en avant seul.
  * **Régression logistique quasi équivalente :** à moins d'un point de rappel de la forêt aléatoire sur les deux années ; un modèle simple et explicable suffit.
  * **Calibration :** probabilité moyenne prédite de 12,1 % pour 11,0 % observé en 2025, et de 12,9 % pour 12,0 % en 2026 ; le décile le plus risqué est légèrement sous-estimé.
  * Détail par année, règle et modèle dans `outputs/metriques.csv`, courbe de 5 % à 30 % du parc signalé dans `outputs/courbe_alertes.csv`, calibration par décile dans `outputs/calibration.csv`.
* **Chiffrage financier** (`src/04_chiffrage.py`, `outputs/chiffrage.csv`) : pour un parc type de 1 000 logements d'avant 1975 et le même nombre de diagnostics que la règle équitable (490 en 2025, 516 en 2026), le modèle repère 23,5 F/G de plus (DPE de 2025) et 19,5 de plus (DPE de 2026). Si l'interdiction de louer de 2028 s'applique, cela évite environ **185 000 €** (2025) et **151 000 €** (2026) de loyers perdus, coût de l'outil déduit ; il est rentable dès que la probabilité que l'interdiction s'applique dépasse **7,5 %** (2025) à **9,0 %** (2026). Ces montants reposent sur les hypothèses du groupe, à confirmer par des devis locaux : 150 € par DPE, 10 mois de loyer perdus par F/G découvert trop tard (60 m² à 14,21 €/m²/mois, soit 8 526 €), 15 000 € pour l'outil. Graphique : `reports/figures/gain_modele_vs_regle_dpe35.png`.

### Résultats retirés
Les premiers résultats (13,7 % de F/G, gain de +31,6 points de rappel, 351 618 € d'économies, seuil de rentabilité à 4,1 %) reposaient sur une cible mal calculée : le coefficient 1,7 était appliqué à toute la consommation dès que le chauffage principal était électrique, sans tenir compte de l'électricité des autres usages ni des seuils des logements de moins de 40 m². Ils sont retirés, ainsi que le graphique de rentabilité qui en découlait. La comparaison du modèle et des règles, puis le chiffrage, ont été refaits avec la cible corrigée (ci-dessus).

## Journal des hypothèses
| Date | Changement | Justification |
|---|---|---|
| 30/11/2026 | Département retenu : Ille-et-Vilaine (35) | Volume suffisant de DPE en 2025 et 2026 pour deux périodes de test |
| 30/11/2026 | **Rejet de la première partie** (« au moins 20 % de F/G dans l'ancien ») | Part mesurée de 11,7 % (IC 95 % : 11,5 à 11,9 %) sur 108 302 logements. Conséquence : un plan de rénovation de tout l'ancien n'est pas justifié ; la question devient le ciblage des diagnostics |
| 30/11/2026 | Seconde partie inchangée : au même nombre d'alertes, le modèle repère au moins 10 points de rappel de plus que la règle, sur 2025 et sur 2026 | À tester avec la cible corrigée |
| 30/11/2026 | **Partie 2 confirmée** | Au même nombre d'alertes que la règle équitable, le modèle gagne +21,3 points de rappel en 2025 (IC 95 % : 19,2 à 23,6) et +16,4 points en 2026 (IC 95 % : 14,1 à 18,9), au-dessus du seuil de 10 points les deux années. La règle du sujet fait moins bien que le hasard (précision sous la part de F/G de l'année) |
| 30/11/2026 | Chiffrage refait avec la cible corrigée | Face à la règle équitable, gain net d'environ 185 000 € (2025) et 151 000 € (2026) pour 1 000 logements anciens si l'interdiction s'applique ; rentable au-delà de 7,5 % à 9,0 % de probabilité d'application. Remplace l'ancien chiffrage (351 618 €, 4,1 %), faux |

## Données
| Source | Producteur | Licence | Extraction | Contenu |
|---|---|---|---|---|
| [DPE Logements existants (depuis juillet 2021)](https://www.data.gouv.fr/datasets/dpe-logements-existants-depuis-juillet-2021/), API `dpe03existant` | ADEME | Licence Ouverte / Etalab 2.0 | 30/11/2026 à 18h58 UTC, filtre `code_departement_ban = 35`, 239 760 lignes, 27 colonnes | Étiquettes, consommations par énergie, caractéristiques du logement |

* **Extrait de référence :** celui du 30/11/2026 à 18h58 UTC (`data/raw/dpe_35_raw_2026-11-30_18h58.parquet`). Un premier extrait du même jour à 15h56 n'a pas été conservé ; celui de 18h58 a le même nombre de lignes et redonne exactement ses chiffres de nettoyage (232 758 logements, 108 302 d'avant 1975, 11,7 % de F/G aux règles 2027). Tous les résultats du dépôt, modèles compris, sont calculés sur l'extrait de 18h58.
* Les données brutes et nettoyées ne sont pas dans le dépôt (`data/` est ignoré par Git) : les scripts permettent d'obtenir le même extrait. La base est mise à jour chaque semaine par l'ADEME, donc un nouvel extrait peut différer légèrement.
* **Données personnelles :** aucune adresse ni coordonnée n'est téléchargée ; les numéros de DPE (qui permettent de retrouver une adresse) servent seulement au dédoublonnage et sont supprimés du fichier nettoyé. Aucune prédiction par logement n'est publiée dans le dépôt, seulement des résultats agrégés.

## Méthode de la cible 2027
`a_risque = 1` si le logement est F ou G avec le coefficient électricité de 1,7 en vigueur au 1er janvier 2027. On part de l'énergie primaire enregistrée et on ne corrige que la part électrique, tous usages confondus, avec le coefficient réellement utilisé lors du DPE (1,9 pour la grande majorité, y compris des DPE antérieurs à 2026 déjà mis à jour, ou 2,3), déduit logement par logement. Les seuils des logements de moins de 40 m² sont ceux de l'arrêté du 25 mars 2024. Le script écrit deux contrôles dans `outputs/controles_cible_2027.csv`.

## Structure du dépôt
* `src/01_collecte.py` : collecte d'un département via l'API de l'ADEME.
* `src/02_nettoyage_cible.py` : nettoyage avec journal, cible 2027, contrôles et chiffres clés.
* `src/03_modeles.py` : règles de référence, régression logistique et forêt aléatoire réglées sur 2024, test sur 2025 et 2026 au même nombre d'alertes, IC 95 % du gain (1 000 tirages) et calibration.
* `src/04_chiffrage.py` : gain net du modèle face aux règles selon la probabilité que l'interdiction de 2028 s'applique, à partir de `outputs/metriques.csv` et des hypothèses de coût du groupe.
* `outputs/` : fichiers agrégés produits par les scripts (journal de nettoyage, contrôles, parts de F/G, réglages, métriques, courbe d'alertes, calibration, verdict de la partie 2, chiffrage). Aucune prédiction par logement.
* `notebooks/` : notebook d'exploration initial (ses résultats sont remplacés, voir son en-tête).
* `reports/figures/` : graphiques produits par les scripts.
* `data/` : dossiers locaux ignorés par Git (RGPD et poids des fichiers).

## Reproduire l'analyse
```bash
pip install -r requirements.txt
python src/01_collecte.py --dept 35        # environ 24 pages d'API, écrit data/raw/
python src/02_nettoyage_cible.py           # écrit data/processed/ et outputs/
python src/03_modeles.py                   # écrit les métriques, la courbe d'alertes et la calibration dans outputs/
python src/04_chiffrage.py                 # écrit outputs/chiffrage.csv et le graphique de reports/figures/
```

## Limites connues
* **Sélection :** seuls les logements vendus ou loués depuis juillet 2021 ont un DPE dans la base ; la part de F/G de l'ancien varie de 9,2 % (DPE de 2024) à 16,2 % (DPE de 2021) selon l'année du diagnostic.
* **Estimation conventionnelle :** l'étiquette DPE estime une consommation standardisée, pas la consommation réelle.
* **Ruptures de méthode :** seuils des petites surfaces en juillet 2024, coefficient électricité à 1,9 en janvier 2026 puis à 1,7 en janvier 2027.
* **Année de construction :** absente dans 34,6 % des DPE, remplacée par la période de construction.
