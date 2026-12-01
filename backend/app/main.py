from fastapi import FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware
from typing import Optional, List, Dict, Any

from app.services.data_service import data_service
from app.services.ml_service import ml_service
from app.models.schemas import (
    PredictionRequest,
    PredictionResponse,
    CommuneItem,
    KPIsResponse
)

app = FastAPI(
    title="API Data to Decision - DPE Ille-et-Vilaine (35)",
    description="Backend d'analyse DPE et d'aide à la décision pour le parc Néotoa et les passoires thermiques 2027/2028",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def read_root():
    return {
        "status": "online",
        "message": "API Data to Decision - DPE & Néotoa 35 opérationnelle",
        "docs": "/docs"
    }

@app.get("/api/kpis", response_model=KPIsResponse)
def get_kpis():
    return data_service.get_kpis()

@app.get("/api/communes", response_model=List[CommuneItem])
def get_communes(
    search: Optional[str] = Query(None, description="Recherche par nom de commune"),
    priorite: Optional[str] = Query(None, description="Filtre priorité Néotoa (ex: 'Rénover', 'Diagnostiquer')")
):
    return data_service.get_communes(search=search, priorite=priorite)

@app.post("/api/predict", response_model=PredictionResponse)
def predict_dpe_risk(request: PredictionRequest):
    return ml_service.predict_risk(
        annee_construction=request.annee_construction,
        type_batiment=request.type_batiment,
        energie_chauffage=request.energie_chauffage,
        surface_habitable=request.surface_habitable,
        materiau_murs=request.materiau_murs
    )
