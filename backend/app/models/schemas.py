from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any

class PredictionRequest(BaseModel):
    annee_construction: int = Field(..., ge=1800, le=2030, description="Année de construction du bâtiment (ex: 1968)")
    type_batiment: str = Field(default="maison", description="'maison' ou 'appartement'")
    energie_chauffage: str = Field(default="électricité", description="Type d'énergie: électricité, gaz, fioul, bois, réseau de chaleur, autres")
    surface_habitable: float = Field(default=75.0, ge=9.0, le=600.0, description="Surface habitable en m²")
    materiau_murs: Optional[str] = Field(default="indéterminé", description="pierre, brique, béton, etc.")

class PredictionResponse(BaseModel):
    probabilite_passoire_pct: float
    niveau_risque: str
    classe_estimee_2027: str
    statut_legal: str
    badge_color: str
    action_recommandee: str
    parametres_entree: Dict[str, Any]
    facteurs_impact: List[str]

class CommuneItem(BaseModel):
    nom: str
    code_insee: Optional[str] = None
    lat: float
    lng: float
    population: Optional[int] = None
    total_logements_anciens: float
    passoires_estimees_global: int
    part_passoires_global_pct: float
    neotoa_logements: int
    neotoa_passoires_connues: int
    neotoa_a_diagnostiquer: int
    neotoa_passoires_attendues: float
    surface_a_renover_m2: float
    statut_recommande: str
    priorite_neotoa: str

class KPIsResponse(BaseModel):
    departement: Dict[str, Any]
    neotoa: Dict[str, Any]
    calendrier_loi: List[Dict[str, Any]]
    repartition_dpe_neotoa: List[Dict[str, Any]]
    impact_inaction: Dict[str, Any]
