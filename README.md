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

### Chiffrage des options (horizon : prochaine échéance de chaque bail, au plus tard 2033)
`src/04_chiffrage.py` chiffre cinq options pour un parc type de **1 000 logements d'avant 1975**, avec les taux de F/G, le rappel et la précision mesurés sur les DPE de 2026 (2025 pour comparer). Toutes les hypothèses sont dans `params.yaml`, avec une valeur basse, centrale et haute, un statut (« source » : chiffre public cité ; « hypothèse » : choix du groupe) et leur source.

**Options :** A ne rien faire ; B plan ciblé par le modèle (10 %, 15 % ou 25 % du parc signalé, et au même nombre d'alertes que chaque règle) ; C plan ciblé par la règle du sujet ; C' plan ciblé par la règle équitable ; D tout diagnostiquer.

**Formule :** chaque F/G finit par être confronté à l'interdiction à la prochaine échéance de son bail (renouvellement, reconduction ou départ du locataire). Avec la probabilité p que l'interdiction s'applique, il est alors rénové :
* F/G repéré : p × (coût de rénovation − aides + loyer × surface × mois perdus planifiés) ;
* F/G non repéré : p × (coût de rénovation × (1 + surcoût d'urgence) − aides + loyer × surface × mois perdus en urgence).

Les diagnostics sont certains ; l'outil et la conformité (registre RGPD, information des locataires, revue annuelle) ne concernent que B. Leurs coûts récurrents sont comptés sur 4 ans : l'outil sert à la campagne de diagnostics 2027-2030, tandis que les rénovations qui suivent, jusqu'en 2033, n'en ont pas besoin. Les surfaces sont les moyennes réelles des F/G d'avant 1975 (45,7 m² pour les appartements, 93,1 m² pour les maisons) et les loyers ceux de chaque type. La part des baux confrontés à l'interdiction avant 2030 vaut **q = 1 − 0,5 × (1 − r)³**, soit 0,69 / 0,74 / 0,79 pour une rotation annuelle des locataires r de 15 / 20 / 25 % (bail de 6 ans d'une personne morale, dont la moitié arrive à échéance en 3 ans) : elle est indiquée, mais n'entre pas dans la comparaison des coûts.

**Scénario central, DPE de 2026, p = 0,5** (coût pour le bailleur ; collectivité et locataires à 0 en central) :

| Option | Alertes | F/G repérés / non repérés | Diagnostics | Coût bailleur | Économie par rapport à A |
|---|---|---|---|---|---|
| A ne rien faire | 0 | 0 / 119 | 0 € | 4 236 k€ | — |
| B à 10 % du parc | 100 | 48 / 71 | 24 k€ | 4 030 k€ | 206 k€ |
| B à 15 % | 150 | 57 / 62 | 36 k€ | 3 995 k€ | 241 k€ |
| B à 25 % | 250 | 73 / 47 | 59 k€ | 3 941 k€ | 295 k€ |
| B au nombre d'alertes de C (24,3 %) | 243 | 72 / 48 | 58 k€ | 3 944 k€ | 292 k€ |
| B au nombre d'alertes de C' (51,5 %) | 515 | 98 / 21 | 115 k€ | 3 879 k€ | 356 k€ |
| C règle du sujet | 243 | 23 / 97 | 46 k€ | 4 187 k€ | 49 k€ |
| C' règle équitable | 515 | 79 / 41 | 112 k€ | 3 953 k€ | 283 k€ |
| D tout diagnostiquer | 1 000 | 119 / 0 | 211 k€ | 3 857 k€ | 379 k€ |

* **B à 51,5 % et D sont à égalité en central :** 22 k€ d'écart en faveur de D sur les DPE de 2026, moins que l'incertitude sur le coût de l'outil, et l'ordre s'inverse sur ceux de 2025 (B moins cher de 1 k€).
* **Valeur du modèle, au même nombre d'alertes :** **+74 k€ (2026) et +91 k€ (2025) face à la règle équitable**, environ **+240 k€ face à la règle du sujet** (243 k€ et 240 k€) ; elle devient légèrement négative si p = 0 (−19 à −34 k€) : sans interdiction, personne ne rénove et le modèle coûte seulement son outil.
* **Valeurs de p où la meilleure option change** (autres paramètres au central) : A jusqu'à p ≈ 10 % (9,7 % en 2026, 10,1 % en 2025) ; puis B, sur une part du parc de plus en plus large ; B à 51,5 % dès 23,7 à 24,1 % ; D au-delà de 38,1 % (2026) à 50,8 % (2025). Détail dans `outputs/options_bascule_p.csv`, y compris avec les autres paramètres au bas et au haut.
* **Taille du parc** (`outputs/options_taille_parc.csv`, paramètres au central, DPE de 2026). Seul le coût de l'outil et de la conformité (25 200 €) ne dépend pas de la taille du parc : la valeur du modèle augmente donc avec N.
  * **Seuil de p à partir duquel B à 15 % coûte moins cher que A :** 14,3 % pour 500 logements, 10,2 % pour 1 000 logements, 6,8 % pour 5 000 logements.
  * **Économie de B à 15 % par rapport à A :** 108 k€, 241 k€ et 1 306 k€.
  * **Ordre de grandeur de N = 1 000 :** la SCPI Kyaneos Pierre, SCPI résidentielle investie dans l'ancien en région, compte 4 918 lots et 635 actifs au 4e trimestre 2025 ([source](https://www.meilleurescpi.com/actualites/renovation-acquisitions-et-dividende-en-hausse-kyaneos-pierre-poursuit-son-developpement-au-t4-2025/)). 1 000 logements correspondent au parc type d'un bailleur de taille moyenne dans un département, soit environ un cinquième d'une SCPI nationale de ce type. C'est une hypothèse ancrée sur une source.

**Recommandation par tranches**, tirée des valeurs de bascule :
1. **Tout de suite :** diagnostiquer les **10 à 15 %** du parc les plus à risque selon le modèle (rentable dès p ≈ 10 %).
2. **Si la loi qui supprime les interdictions n'est pas adoptée (p > 24 %) :** élargir à **environ 50 %** du parc.
3. **Si l'interdiction est confirmée (p > 38 à 51 %) :** tout diagnostiquer.

Dans chaque tranche, l'ordre suit le score du modèle, puis la date de fin de bail. Un DPE valide est de toute façon obligatoire pour relouer ; le modèle sert à fixer l'ordre des diagnostics et des travaux.

**Sensibilité :** `reports/figures/sensibilite_b_moins_a.png` montre l'effet de chaque paramètre, de sa valeur basse à sa valeur haute, sur B (15 %) moins A. B moins A vaut −241 k€ en central et ne devient positif que si p = 0 ; après p, ce sont le surcoût d'urgence et les mois perdus en urgence qui pèsent le plus ; les aides n'ont pas d'effet sur l'écart (elles réduisent toutes les options de la même façon). Les loyers par époque de construction (test à part, ligne `central_loyer_par_epoque`) augmentent les coûts de 5 à 24 k€ selon l'option, sans changer le classement.

**Locataires :** rien n'est monétisé sans source (0 € en central, travaux planifiés entre deux baux dans un logement vide). Effets qualitatifs : déménagement forcé si le bail n'est pas renouvelé, travaux en site occupé, factures d'énergie élevées tant que le logement n'est pas rénové.

**Principales sources** (détail et statut de chaque valeur dans `params.yaml`) :
* **Coût de rénovation :** 41 500 / 59 474 / 64 167 € (SDES, aides de l'Anah à la rénovation d'ampleur en 2024 ; bilan Anah 2025 de MaPrimeRénov' parcours accompagné ; propriétaires bailleurs Loc'Avantages 2024 d'après le SDES).
* **Prix du DPE :** 155 à 268 € selon le type de logement (Kiwidiag, data.gouv.fr, MoneyVox).
* **Loyers :** ADIL 35, observatoire local des loyers, Rennes Métropole 2025, 1er quartile, médiane et 3e quartile par type.
* **Aides :** 0 € en central, car un bailleur personne morale n'a pas droit à MaPrimeRénov'. La valeur haute (22 458 €) correspond à Loc'Avantages, qui impose un loyer plafonné.

Le surcoût d'urgence, les mois de loyer perdus, la probabilité p, l'outil et la conformité sont des hypothèses du groupe.

Fichiers : `outputs/options.csv` (par année, scénario, option et partie, coûts ponctuels et récurrents séparés), `outputs/options_ecarts.csv`, `outputs/options_sensibilite.csv`, `outputs/options_bascule_p.csv`.

### Où le modèle se trompe et sur quoi il s'appuie
`src/05_analyse_erreurs.py` réutilise le modèle retenu sur 2024 (même découpage, mêmes réglages, aucun nouveau réglage), sur les logements d'avant 1975 uniquement.

**Rappel par sous-groupe** (`outputs/erreurs_sous_groupes.csv`) : rappel du modèle à deux niveaux d'alerte, 15 % du parc signalé et le nombre d'alertes de la règle équitable. Les DPE de 2025 et de 2026 sont donnés séparément.

| Sous-groupe | 15 % du parc (2025 / 2026) | Alertes de la règle équitable (2025 / 2026) |
|---|---|---|
| Ensemble | 50,2 % / 47,8 % | 84,5 % / 82,2 % |
| Appartements | **8,6 % / 7,4 %** | **64,0 % / 59,8 %** |
| Maisons | 74,2 % / 70,3 % | 96,4 % / 94,6 % |
| Moins de 40 m² | **15,8 % / 10,6 %** | 83,1 % / **70,9 %** |
| 40 m² et plus | 58,8 % / 56,0 % | 84,9 % / 84,7 % |
| Rennes | **14,6 % / 12,3 %** | **73,8 % / 66,8 %** |
| Reste du département | 64,8 % / 61,4 % | 88,9 % / 88,1 % |
| Chauffage au fioul | 100 % / 100 % | 100 % / 100 % |
| Chauffage électrique | **23,3 % / 20,3 %** | 79,8 % / 73,6 % |
| Chauffage au gaz | **22,7 % / 20,8 %** | 75,2 % / 75,0 % |
| Réseau de chaleur | **1,8 % / 0,0 %** | **13,0 % / 6,7 %** |

En gras : plus de 10 points sous le rappel global. Le sous-groupe « autres énergies » compte moins de 30 F/G (26 en 2025, 21 en 2026) et il est marqué « peu fiable » dans le fichier.

* **Les F/G manqués se concentrent sur quatre groupes.** Ce sont les appartements, les logements de moins de 40 m², ceux de Rennes et ceux chauffés par un réseau de chaleur (45 F/G en 2026, 54 en 2025). Les trois premiers se recoupent largement.
* **À 15 % du parc, le modèle signale d'abord les maisons et les logements au fioul.** Pour ces groupes, le rappel atteint 70 à 100 %. Les logements chauffés à l'électricité ou au gaz sont aussi en retrait, avec 20 à 23 % de rappel.
* **À 15 % du parc, le rappel bas est d'abord un effet de budget.** Le modèle signale en priorité les groupes où les F/G sont les plus fréquents. Sur les DPE de 2026, la part de F/G est de :
  * 18,9 % chez les maisons et 51,8 % au fioul ;
  * 7,2 % chez les appartements et 7,9 % à Rennes ;
  * 9,3 % pour les moins de 40 m² et l'électricité, 11,2 % pour le gaz ;
  * 1,6 % pour le réseau de chaleur.

  Avec un budget de 15 %, les alertes partent donc d'abord vers les maisons et le fioul.
* **Au nombre d'alertes de la règle équitable, l'écart se réduit, sauf pour le réseau de chaleur.** Écart au rappel global, 2025 puis 2026 :

  | Sous-groupe | À 15 % du parc | Au nombre d'alertes de la règle équitable |
  |---|---|---|
  | Appartements | −42 / −40 points | −20 / −22 points |
  | Rennes | −36 / −36 points | −11 / −15 points |
  | Moins de 40 m² | −34 / −37 points | −1 / −11 points |
  | Électricité | −27 / −28 points | −5 / −9 points |
  | Gaz | −28 / −27 points | −9 / −7 points |
  | Réseau de chaleur | −48 / −48 points | **−72 / −76 points** |

  Pour le réseau de chaleur, l'écart s'aggrave : les F/G y sont trop rares pour que le modèle les signale.
* **Conséquence :** dans un plan par tranches, les locataires des petits appartements, surtout à Rennes, seraient diagnostiqués en dernier. Ils resteraient plus longtemps dans un logement F/G.
* **Correctif proposé (non chiffré) :** dans la première tranche, réserver une part des diagnostics aux appartements les mieux classés par le modèle.
* **Ces groupes serviront à l'analyse des personnes désavantagées (étape 4.4).** Leurs locataires ont plus de chances de voir un F/G découvert tard, à l'échéance du bail. Ce sont des logements plus petits, plus souvent en ville et en immeuble.

**Sur quoi le modèle s'appuie** (`outputs/importance_variables.csv`, figure `reports/figures/importance_variables.png`). C'est une importance par permutation, calculée sur la validation 2024 : baisse de la précision moyenne quand on mélange une variable, sur 10 répétitions. Les modèles sont entraînés sur les DPE de juillet 2021 à 2023.

| Rang | Forêt aléatoire | Régression logistique |
|---|---|---|
| 1 | Énergie de chauffage (0,235) | Énergie de chauffage (0,237) |
| 2 | Surface habitable (0,088) | Type de logement (0,147) |
| 3 | Type de logement (0,043) | Surface habitable (0,102) |
| 4 | Commune (0,029) | Hauteur sous plafond (0,030) |
| 5 | Chauffage individuel ou collectif (0,026) | Chauffage individuel ou collectif (0,028) |
| 6 | Période de construction (0,024) | Commune (0,018) |
| 7 | Hauteur sous plafond (0,019) | Zone climatique (0,0001) |
| 8 | Année de construction (0,006) | Période de construction (0,0001) |

* **Les deux modèles s'appuient d'abord sur l'énergie de chauffage, puis sur le type de logement et la surface.** Ils ne s'appuient presque pas sur la période ou l'année de construction, puisque tous les logements étudiés datent d'avant 1975.
* **Plus forts coefficients de la régression logistique :**
  * le fioul fait monter le risque (+1,70) ;
  * le chauffage mixte collectif-individuel (−1,53), le réseau de chaleur (−1,33), les appartements (−0,90), une plus grande surface (−0,80 par écart-type) et l'électricité (−0,74) le font baisser ;
  * 8 des 15 plus forts coefficients concernent des communes particulières.

  La liste complète des 15 coefficients, avec leur signe, est dans le fichier.

**Prédictions agrégées pour le prototype** (`outputs/predictions_agregees.csv`) : test 2026, par commune × période de construction × énergie. Pour chaque case : nombre de logements, F/G observés, score moyen, et alertes au taux de 15 %.
* **Regroupement des petites cases :** celles de moins de 10 logements sont regroupées dans « autres communes », pour la même période et la même énergie. Pour le réseau de chaleur, même ce regroupement reste sous 10 logements : ces cases sont ajoutées à la case « autres énergies » des autres communes, pour la même période.
* **Contrôle :** le fichier compte 208 lignes, et aucune n'a moins de 10 logements (le script le vérifie). Aucune prédiction par logement n'est publiée.

### Résultats retirés
Les premiers résultats (13,7 % de F/G, gain de +31,6 points de rappel, 351 618 € d'économies, seuil de rentabilité à 4,1 %) reposaient sur une cible mal calculée : le coefficient 1,7 était appliqué à toute la consommation dès que le chauffage principal était électrique, sans tenir compte de l'électricité des autres usages ni des seuils des logements de moins de 40 m². Ils sont retirés, ainsi que le graphique de rentabilité qui en découlait. La comparaison du modèle et des règles, puis le chiffrage, ont été refaits avec la cible corrigée (ci-dessus).

Le premier chiffrage refait avec la cible corrigée (environ 185 000 € et 151 000 € de gain face à la règle équitable, rentable dès 7,5 à 9,0 % de probabilité, `outputs/chiffrage.csv` et `gain_modele_vs_regle_dpe35.png`) est aussi retiré : il reposait sur une surface de 60 m² et un loyer sans source locale, et ne comptait que les loyers perdus. Il est remplacé par le chiffrage des options.

## Journal des hypothèses
| Date | Changement | Justification |
|---|---|---|
| 30/11/2026 | Département retenu : Ille-et-Vilaine (35) | Volume suffisant de DPE en 2025 et 2026 pour deux périodes de test |
| 30/11/2026 | **Rejet de la première partie** (« au moins 20 % de F/G dans l'ancien ») | Part mesurée de 11,7 % (IC 95 % : 11,5 à 11,9 %) sur 108 302 logements. Conséquence : un plan de rénovation de tout l'ancien n'est pas justifié ; la question devient le ciblage des diagnostics |
| 30/11/2026 | Seconde partie inchangée : au même nombre d'alertes, le modèle repère au moins 10 points de rappel de plus que la règle, sur 2025 et sur 2026 | À tester avec la cible corrigée |
| 30/11/2026 | **Partie 2 confirmée** | Au même nombre d'alertes que la règle équitable, le modèle gagne +21,3 points de rappel en 2025 (IC 95 % : 19,2 à 23,6) et +16,4 points en 2026 (IC 95 % : 14,1 à 18,9), au-dessus du seuil de 10 points les deux années. La règle du sujet fait moins bien que le hasard (précision sous la part de F/G de l'année) |
| 30/11/2026 | Chiffrage refait avec la cible corrigée | Face à la règle équitable, gain net d'environ 185 000 € (2025) et 151 000 € (2026) pour 1 000 logements anciens si l'interdiction s'applique ; rentable au-delà de 7,5 % à 9,0 % de probabilité d'application. Remplace l'ancien chiffrage (351 618 €, 4,1 %), faux |
| 30/11/2026 | Chiffrage des options A, B, C, C', D (`params.yaml`, sources et statuts) | Remplace le chiffrage précédent (surface de 60 m², loyer sans source locale, loyers perdus seulement) |
| 30/11/2026 | **Correction de la formule de coût** | Ancienne version : rénovation des F/G repérés comptée sans tenir compte de p, et rénovations après 2030 oubliées (seule la part q des baux arrivant à échéance avant 2030 était comptée pour les F/G non repérés), ce qui faisait de « ne rien faire » l'option la moins chère pour tout p. Nouvelle version : chaque F/G est confronté à l'interdiction à la prochaine échéance de son bail et rénové avec la probabilité p, repéré ou non ; q est seulement indiqué |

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
* `src/04_chiffrage.py` : chiffrage des options A, B, C, C' et D jusqu'à la prochaine échéance de chaque bail (scénarios bas, central et haut, sensibilité, valeurs de p où la recommandation change). Réutilise le modèle de `src/03` sans le modifier et vérifie qu'il retrouve les rappels de `outputs/courbe_alertes.csv` et `outputs/metriques.csv`.
* `src/05_analyse_erreurs.py` : rappel et précision par sous-groupe, importance des variables sur la validation 2024, prédictions agrégées du test 2026 pour le prototype (cases d'au moins 10 logements).
* `params.yaml` : hypothèses du chiffrage (valeur basse, centrale et haute, statut et source).
* `outputs/` : fichiers agrégés produits par les scripts (journal de nettoyage, contrôles, parts de F/G, réglages, métriques, courbe d'alertes, calibration, verdict de la partie 2, options, écarts, sensibilité, bascules de p). Aucune prédiction par logement.
* `notebooks/` : notebook d'exploration initial (ses résultats sont remplacés, voir son en-tête).
* `reports/figures/` : graphiques produits par les scripts.
* `data/` : dossiers locaux ignorés par Git (RGPD et poids des fichiers).

## Reproduire l'analyse
```bash
pip install -r requirements.txt
python src/01_collecte.py --dept 35        # environ 24 pages d'API, écrit data/raw/
python src/02_nettoyage_cible.py           # écrit data/processed/ et outputs/
python src/03_modeles.py                   # écrit les métriques, la courbe d'alertes et la calibration dans outputs/
python src/04_chiffrage.py                 # lit params.yaml, écrit outputs/options*.csv et le graphique de sensibilité
python src/05_analyse_erreurs.py           # écrit les erreurs par sous-groupe, l'importance des variables et les prédictions agrégées
```

## Limites connues
* **Sélection :** seuls les logements vendus ou loués depuis juillet 2021 ont un DPE dans la base ; la part de F/G de l'ancien varie de 9,2 % (DPE de 2024) à 16,2 % (DPE de 2021) selon l'année du diagnostic.
* **Estimation conventionnelle :** l'étiquette DPE estime une consommation standardisée, pas la consommation réelle.
* **Ruptures de méthode :** seuils des petites surfaces en juillet 2024, coefficient électricité à 1,9 en janvier 2026 puis à 1,7 en janvier 2027.
* **Année de construction :** absente dans 34,6 % des DPE, remplacée par la période de construction.
* **Loyers :** ceux de Rennes Métropole, appliqués à tout le département ; ils surestiment probablement les loyers hors métropole.
* **Coût de rénovation :** moyennes de rénovations d'ampleur (gain énergétique moyen de 65 à 69 %). Que ces travaux fassent sortir un logement de F/G est une hypothèse, pas un résultat du modèle.
* Les montants ne sont pas actualisés : rénover en 2027 ou en 2032 coûte la même somme dans le calcul.
* **Poids des communes dans la régression :** 8 des 15 plus forts coefficients de la régression logistique portent sur des communes particulières. La commune capte probablement le type de bâti local et la présence de réseaux de chaleur. Son poids reste modéré dans l'importance par permutation : 4e pour la forêt aléatoire, 6e pour la régression.
* Le libellé "Électricité d'origine renouvelable utilisée dans le bâtiment" n'est pas corrigé dans le recalcul de la cible (cas très rare).
* **Parc type :** le parc de 1 000 logements reprend la composition des logements d'avant 1975 diagnostiqués en 2026 (ou 2025), pas celle du parc réel du bailleur.
