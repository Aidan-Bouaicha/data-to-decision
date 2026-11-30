# Priorisation des rénovations énergétiques (DPE F/G) — Ille-et-Vilaine (35)

Projet *Data to Decision* visant à aider un bailleur institutionnel (foncière ou SCPI résidentielle) à repérer ses logements anciens sans DPE à fort risque d'être classés **F ou G** aux règles du **1er janvier 2027**, afin de planifier les diagnostics et rénovations avant l'échéance légale de 2028.

## Résultats clés (Département 35)
* **Remise en cause de l'hypothèse initiale (seuil à 20 %) :** Sur les **111 304 logements** construits avant 1975 du département, seuls **13,7 %** restent classés F ou G aux règles de 2027 (coefficient électricité abaissé à 1,7).
* **Performance du modèle vs règle métier :** À taux d'alerte égal (~24,3 % du parc ancien diagnostiqué), notre **Régression Logistique** atteint un rappel de **56,8 %** sur les DPE de 2026 contre **25,3 %** pour la règle métier (*appartement < 1970 chauffé à l'électricité ou au fioul*), soit un gain de **+31,6 points** (+35,2 points sur 2025).
* **Impact financier (parc type de 1 000 logements anciens) :** Pour un budget identique de 243 diagnostics (36 450 €), le modèle détecte **43 passoires supplémentaires** et économise **351 618 € nets** (coût de l'outil déduit) si l'interdiction de location s'applique en 2028. Le modèle reste rentable dès que la probabilité d'application de la loi dépasse **4,1 %**.

## Structure du dépôt
* `notebooks/` : Scripts et notebooks de collecte API ADEME, nettoyage/cible 2027, modélisation comparative et simulation financière.
* `reports/figures/` : Graphiques de résultats et de sensibilité financière (`rentabilite_modele_dpe35.png`).
* `data/` : Dossiers locaux ignorés par Git (RGPD et poids des fichiers).

## Reproduire l'analyse
```bash
pip install -r requirements.txt