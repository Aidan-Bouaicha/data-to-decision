import os
import json
import urllib.request
import pandas as pd
from pathlib import Path
from typing import Dict, Any, List, Optional

BASE_DIR = Path(__file__).resolve().parent.parent.parent
DATA_DIR = BASE_DIR.parent / "data" / "processed"
CACHE_DIR = BASE_DIR / "cache"

class DataService:
    def __init__(self):
        CACHE_DIR.mkdir(exist_ok=True)
        self.geo_cache_file = CACHE_DIR / "communes_geo_35.json"
        self.neotoa_df: Optional[pd.DataFrame] = None
        self.estimation_df: Optional[pd.DataFrame] = None
        self.geo_coords: Dict[str, Dict[str, Any]] = {}
        self.combined_communes: List[Dict[str, Any]] = []
        self.kpis: Dict[str, Any] = {}
        
        self._load_geo_data()
        self._load_datasets()
        self._build_combined_communes()
        self._calculate_kpis()

    def _normalize_name(self, name: str) -> str:
        if not name:
            return ""
        import unicodedata
        n = unicodedata.normalize('NFKD', str(name).strip().lower())
        return "".join([c for c in n if not unicodedata.combining(c)]).replace('-', ' ')

    def _load_geo_data(self):
        if self.geo_cache_file.exists():
            try:
                with open(self.geo_cache_file, 'r', encoding='utf-8') as f:
                    self.geo_coords = json.load(f)
                    return
            except Exception as e:
                print(f"Erreur chargement cache geo: {e}")
        
        try:
            url = "https://geo.api.gouv.fr/departements/35/communes?fields=nom,code,centre,surface,population"
            req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'})
            with urllib.request.urlopen(req, timeout=10) as resp:
                data = json.loads(resp.read().decode('utf-8'))
                coords_dict = {}
                for item in data:
                    nom = item.get("nom", "")
                    norm = self._normalize_name(nom)
                    centre = item.get("centre", {}).get("coordinates", [None, None])
                    coords_dict[norm] = {
                        "code": item.get("code"),
                        "nom_officiel": nom,
                        "lng": centre[0],
                        "lat": centre[1],
                        "surface": item.get("surface"),
                        "population": item.get("population")
                    }
                self.geo_coords = coords_dict
                with open(self.geo_cache_file, 'w', encoding='utf-8') as f:
                    json.dump(coords_dict, f, ensure_ascii=False, indent=2)
        except Exception as e:
            print(f"Impossible de récupérer les coordonnées en direct: {e}")
            self.geo_coords = {}

    def _load_datasets(self):
        est_file = DATA_DIR / "estimation_passoires_par_commune.csv"
        neo_file = DATA_DIR / "neotoa_priorites_par_commune.csv"
        
        if est_file.exists():
            self.estimation_df = pd.read_csv(est_file)
        else:
            self.estimation_df = pd.DataFrame()
            
        if neo_file.exists():
            self.neotoa_df = pd.read_csv(neo_file)
        else:
            self.neotoa_df = pd.DataFrame()

    def _build_combined_communes(self):
        communes_dict = {}

        if not self.estimation_df.empty:
            for _, row in self.estimation_df.iterrows():
                nom = str(row["libelle_commune_insee"]).strip()
                norm = self._normalize_name(nom)
                communes_dict[norm] = {
                    "nom": nom,
                    "code_insee": "",
                    "lat": 48.1173,
                    "lng": -1.6778,
                    "population": None,
                    "total_logements_anciens": float(row.get("logements", 0)),
                    "passoires_estimees_global": int(row.get("passoires", 0)),
                    "part_passoires_global_pct": float(row.get("part_%", 0.0)),
                    "neotoa_logements": 0,
                    "neotoa_passoires_connues": 0,
                    "neotoa_a_diagnostiquer": 0,
                    "neotoa_passoires_attendues": 0.0,
                    "priorite_neotoa": "3 - Néant / Autre"
                }

        if not self.neotoa_df.empty:
            for _, row in self.neotoa_df.iterrows():
                nom = str(row["libelle_commune_insee"]).strip()
                norm = self._normalize_name(nom)
                
                if norm not in communes_dict:
                    communes_dict[norm] = {
                        "nom": nom,
                        "code_insee": "",
                        "lat": 48.1173,
                        "lng": -1.6778,
                        "population": None,
                        "total_logements_anciens": 0,
                        "passoires_estimees_global": 0,
                        "part_passoires_global_pct": 0.0,
                        "neotoa_logements": 0,
                        "neotoa_passoires_connues": 0,
                        "neotoa_a_diagnostiquer": 0,
                        "neotoa_passoires_attendues": 0.0,
                        "priorite_neotoa": "3 - Néant"
                    }
                
                c = communes_dict[norm]
                c["neotoa_logements"] = int(row.get("logements", 0))
                c["neotoa_passoires_connues"] = int(row.get("passoires_connues", 0))
                c["neotoa_a_diagnostiquer"] = int(row.get("a_diagnostiquer", 0))
                c["neotoa_passoires_attendues"] = float(row.get("passoires_attendues_sans_dpe", 0.0))
                
                if c["neotoa_passoires_connues"] > 0:
                    c["priorite_neotoa"] = "1 - Rénover d'urgence"
                elif c["neotoa_a_diagnostiquer"] > 0:
                    c["priorite_neotoa"] = "2 - Diagnostiquer"
                else:
                    c["priorite_neotoa"] = "3 - Conforme / Récent"

        for norm, item in communes_dict.items():
            if norm in self.geo_coords:
                geo = self.geo_coords[norm]
                item["lat"] = geo.get("lat") or 48.1173
                item["lng"] = geo.get("lng") or -1.6778
                item["code_insee"] = geo.get("code") or ""
                item["population"] = geo.get("population")
            else:
                for geo_norm, geo in self.geo_coords.items():
                    if norm.startswith(geo_norm) or geo_norm.startswith(norm):
                        item["lat"] = geo.get("lat") or 48.1173
                        item["lng"] = geo.get("lng") or -1.6778
                        item["code_insee"] = geo.get("code") or ""
                        item["population"] = geo.get("population")
                        break

        self.combined_communes = sorted(
            list(communes_dict.values()),
            key=lambda x: (x["neotoa_passoires_connues"], x["neotoa_passoires_attendues"], x["total_logements_anciens"]),
            reverse=True
        )

    def _calculate_kpis(self):
        total_log_anciens = sum(c["total_logements_anciens"] for c in self.combined_communes)
        total_passoires_estimees = sum(c["passoires_estimees_global"] for c in self.combined_communes)
        part_passoires_dep = (total_passoires_estimees / total_log_anciens * 100) if total_log_anciens > 0 else 14.9
        
        neotoa_total_log = sum(c["neotoa_logements"] for c in self.combined_communes)
        neotoa_pass_connues = sum(c["neotoa_passoires_connues"] for c in self.combined_communes)
        neotoa_a_diag = sum(c["neotoa_a_diagnostiquer"] for c in self.combined_communes)
        neotoa_pass_attendues = sum(c["neotoa_passoires_attendues"] for c in self.combined_communes)

        self.kpis = {
            "departement": {
                "nom": "Ille-et-Vilaine (35)",
                "total_communes": len(self.combined_communes),
                "total_logements_anciens": int(total_log_anciens),
                "passoires_estimees_2027": int(total_passoires_estimees),
                "taux_passoires_2027_pct": round(part_passoires_dep, 1),
                "taux_passoires_prive_pct": 16.3,
                "echeances_legales": {
                    "2025": "Interdiction location étiquette G (en vigueur)",
                    "2027": "Nouvelles règles DPE (électricité à 1.7, surfaces < 40m²)",
                    "2028": "Interdiction location étiquette F (Cible prioritaire)",
                    "2034": "Interdiction location étiquette E"
                }
            },
            "neotoa": {
                "total_logements_35": neotoa_total_log,
                "passoires_connues_renover": neotoa_pass_connues,
                "logements_a_diagnostiquer": neotoa_a_diag,
                "passoires_attendues_estimees": round(neotoa_pass_attendues, 1),
                "taux_passoires_neotoa_pct": round((neotoa_pass_connues + neotoa_pass_attendues) / max(neotoa_total_log, 1) * 100, 2),
                "taux_couverture_dpe_pct": 76.8
            }
        }

    def get_kpis(self) -> Dict[str, Any]:
        return self.kpis

    def get_communes(self, search: Optional[str] = None, priorite: Optional[str] = None) -> List[Dict[str, Any]]:
        results = self.combined_communes
        if search:
            s = self._normalize_name(search)
            results = [c for c in results if s in self._normalize_name(c["nom"])]
        if priorite:
            results = [c for c in results if priorite.lower() in c["priorite_neotoa"].lower()]
        return results

data_service = DataService()
