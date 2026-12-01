# Backend API - DPE & Néotoa 35 (Data to Decision)

API REST développée avec **FastAPI** et **Scikit-learn** pour l'analyse des passoires thermiques (F/G) à l'échéance 2027/2028 en Ille-et-Vilaine (35).

## 🚀 Démarrage rapide

### 1. Installation des dépendances
```bash
py -m pip install -r requirements.txt
```

### 2. Lancement du serveur API
```bash
py -m uvicorn app.main:app --reload --port 8000
```

- **Swagger / OpenAPI Documentation :** [http://localhost:8000/docs](http://localhost:8000/docs)
- **API Root :** [http://localhost:8000/](http://localhost:8000/)

## 📡 Endpoints disponibles

- `GET /api/kpis` : Statistiques clés (Néotoa & département 35).
- `GET /api/communes` : Liste des 332 communes avec géolocalisation et indicateurs de priorité Néotoa.
- `POST /api/predict` : Prédicteur ML de probabilité de passoire F/G (règles 2027).
