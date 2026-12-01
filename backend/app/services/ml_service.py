import os
import joblib
import pandas as pd
import numpy as np
from pathlib import Path
from typing import Dict, Any, Optional
from sklearn.ensemble import HistGradientBoostingClassifier

BASE_DIR = Path(__file__).resolve().parent.parent.parent
DATA_DIR = BASE_DIR.parent / "data" / "processed"
MODEL_PATH = BASE_DIR / "cache" / "dpe_risk_model.joblib"

class MLService:
    def __init__(self):
        self.model = None
        self.feature_columns = [
            "type_batiment",
            "energie_6",
            "periode_construction",
            "surface_habitable_logement",
            "annee_construction"
        ]
        self._load_or_train_model()

    def _normalize_energie(self, energie: str) -> str:
        e = str(energie).lower()
        if "elec" in e: return "électricité"
        if "gaz" in e: return "gaz"
        if "fioul" in e or "fuel" in e: return "fioul"
        if "bois" in e: return "bois"
        if "reseau" in e or "réseau" in e or "chaleur" in e: return "réseau de chaleur"
        return "autres"

    def _determine_periode(self, annee: Optional[int]) -> str:
        if not annee or np.isnan(annee):
            return "avant 1948"
        if annee < 1948:
            return "avant 1948"
        elif annee <= 1974:
            return "1948-1974"
        elif annee <= 1977:
            return "1975-1977"
        elif annee <= 1982:
            return "1978-1982"
        elif annee <= 1988:
            return "1983-1988"
        elif annee <= 2000:
            return "1989-2000"
        elif annee <= 2005:
            return "2001-2005"
        elif annee <= 2012:
            return "2006-2012"
        elif annee <= 2021:
            return "2013-2021"
        else:
            return "après 2021"

    def _load_or_train_model(self):
        if MODEL_PATH.exists():
            try:
                data = joblib.load(MODEL_PATH)
                self.model = data["model"]
                self.columns = data["columns"]
                print("Modèle DPE chargé avec succès depuis le cache.")
                return
            except Exception as e:
                print(f"Erreur chargement modèle depuis cache: {e}")

        parquet_file = DATA_DIR / "dpe_35_propre_cible2027.parquet"
        if parquet_file.exists():
            try:
                print("Entraînement du modèle de risque DPE 2027...")
                df = pd.read_parquet(parquet_file)
                df_clean = df.copy()
                df_clean["annee_construction"] = df_clean["annee_construction"].fillna(
                    df_clean["periode_construction"].map({
                        "avant 1948": 1930,
                        "1948-1974": 1960,
                        "1975-1977": 1976,
                        "1978-1982": 1980,
                        "1983-1988": 1985,
                        "1989-2000": 1995,
                        "2001-2005": 2003,
                        "2006-2012": 2009,
                        "2013-2021": 2017,
                        "après 2021": 2023
                    }).fillna(1980)
                )

                X_raw = pd.DataFrame({
                    "type_batiment": df_clean["type_batiment"].astype(str),
                    "energie_6": df_clean["energie_6"].astype(str),
                    "periode_construction": df_clean["periode_construction"].astype(str),
                    "surface_habitable_logement": df_clean["surface_habitable_logement"].astype(float),
                    "annee_construction": df_clean["annee_construction"].astype(float)
                })

                X = pd.get_dummies(X_raw, drop_first=False)
                y = df_clean["a_risque"].astype(int)

                clf = HistGradientBoostingClassifier(
                    max_iter=150,
                    learning_rate=0.08,
                    max_leaf_nodes=31,
                    random_state=42
                )
                clf.fit(X, y)

                self.model = clf
                self.columns = X.columns.tolist()

                MODEL_PATH.parent.mkdir(exist_ok=True)
                joblib.dump({"model": clf, "columns": self.columns}, MODEL_PATH)
                print("Modèle DPE 2027 entraîné et sauvegardé.")
            except Exception as e:
                print(f"Erreur lors de l'entraînement du modèle: {e}")
                self.model = None

    def predict_risk(
        self,
        annee_construction: int,
        type_batiment: str,
        energie_chauffage: str,
        surface_habitable: float,
        materiau_murs: Optional[str] = "indéterminé"
    ) -> Dict[str, Any]:
        energie_norm = self._normalize_energie(energie_chauffage)
        periode = self._determine_periode(annee_construction)
        batiment_norm = "maison" if "maison" in type_batiment.lower() else "appartement"
        
        probabilite_pct = 0.0

        if self.model and hasattr(self, 'columns'):
            row = pd.DataFrame([{
                "type_batiment": batiment_norm,
                "energie_6": energie_norm,
                "periode_construction": periode,
                "surface_habitable_logement": float(surface_habitable),
                "annee_construction": float(annee_construction)
            }])
            row_encoded = pd.get_dummies(row)
            for col in self.columns:
                if col not in row_encoded.columns:
                    row_encoded[col] = 0
            row_encoded = row_encoded[self.columns]
            
            probas = self.model.predict_proba(row_encoded)[0]
            probabilite_pct = round(float(probas[1] * 100), 1)
        else:
            base_risk = 12.0
            if annee_construction < 1975:
                base_risk += 15.0
            if energie_norm == "fioul":
                base_risk += 35.0
            elif energie_norm == "électricité":
                base_risk += 5.0
            if batiment_norm == "maison":
                base_risk += 8.0
            if surface_habitable < 40:
                base_risk += 6.0
            probabilite_pct = min(max(base_risk, 1.0), 98.0)

        if materiau_murs:
            m = materiau_murs.lower()
            if "pierre" in m or "brique" in m:
                probabilite_pct = min(100.0, round(probabilite_pct * 1.15, 1))
            elif "béton" in m or "beton" in m:
                probabilite_pct = max(0.5, round(probabilite_pct * 0.75, 1))

        if probabilite_pct >= 50.0:
            niveau_risque = "TRÈS ÉLEVÉ (Passoire quasi-certaine F ou G)"
            classe_estimee = "G" if probabilite_pct >= 75.0 else "F"
            statut_legal = "INTERDICTION DE LOCATION IMMINENTE (Dès 2025 pour G, 2028 pour F)"
            badge_color = "red"
            action_recommandee = "Audit énergétique et plan de travaux d'isolation/chauffage immédiats."
        elif probabilite_pct >= 25.0:
            niveau_risque = "MODÉRÉ (Risque de bascule F/G)"
            classe_estimee = "E / F"
            statut_legal = "À surveiller pour 2028 (Rénovation recommandée)"
            badge_color = "orange"
            action_recommandee = "Réaliser un diagnostic DPE officiel pour lever l'incertitude."
        else:
            niveau_risque = "FAIBLE (Conforme probable A à D)"
            classe_estimee = "C / D"
            statut_legal = "Conforme pour la mise en location post-2028"
            badge_color = "green"
            action_recommandee = "Aucun travaux d'urgence requis pour l'échéance 2028."

        facteurs_cles = []
        if annee_construction < 1975:
            facteurs_cles.append("Bâtiment antérieur aux premières réglementations thermiques (1975)")
        if energie_norm == "fioul":
            facteurs_cles.append("Chauffage fioul fortement pénalisé en émissions GES et énergie primaire")
        if batiment_norm == "maison":
            facteurs_cles.append("Maison individuelle (déperditions thermiques plus importantes qu'en collectif)")
        if surface_habitable < 40:
            facteurs_cles.append("Petite surface (< 40m²) soumise au nouveau barème DPE 2024")
        if not facteurs_cles:
            facteurs_cles.append("Caractéristiques globales favorables aux normes énergétiques")

        return {
            "probabilite_passoire_pct": probabilite_pct,
            "niveau_risque": niveau_risque,
            "classe_estimee_2027": classe_estimee,
            "statut_legal": statut_legal,
            "badge_color": badge_color,
            "action_recommandee": action_recommandee,
            "parametres_entree": {
                "annee_construction": annee_construction,
                "periode_estimee": periode,
                "type_batiment": batiment_norm,
                "energie_chauffage": energie_norm,
                "surface_habitable_m2": surface_habitable,
                "materiau_murs": materiau_murs
            },
            "facteurs_impact": facteurs_cles
        }

ml_service = MLService()
