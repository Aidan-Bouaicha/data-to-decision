# DPE Décision 35 — Outil d'Aide à la Décision & Horizon 2027/2028 (OPH Néotoa)

Application complète (Backend FastAPI + Frontend React / TypeScript) conçue pour aider le responsable patrimoine de **Néotoa** (Office Public de l'Habitat d'Ille-et-Vilaine — ~23 000 logements) et les décideurs territoriaux à anticiper les interdictions de location issues de la loi Climat & Résilience (**classe G en 2025, classe F au 1er janvier 2028**), selon les **nouvelles règles de calcul du DPE au 1er janvier 2027** (facteur électricité ramené à 1,7 et seuils spécifiques pour les surfaces < 40 m²).

---

## 📌 Récapitulatif du projet & Ce que fait l'application

### 1. La Problématique Métier
- **Interdiction légale de louer :** Les logements classés **G** sont interdits à la location depuis 2025, et les logements **F** seront interdits dès **2028**.
- **Logements non recensés :** Seuls les logements vendus ou loués récemment disposent d'un DPE (environ 30 % des logements construits avant 1975 dans le département). Près de 7 logements anciens sur 10 n'ont pas de DPE officiel.
- **Objectif de l'application :** Identifier les passoires thermiques avérées et estimer statistiquement le risque pour les bâtiments sans DPE afin d'orienter les budgets de rénovation et les campagnes de diagnostic.

### 2. Fonctionnalités de l'Application
1. **Tableau de Bord & KPIs Clés :**
   - Suivi en temps réel des volumes de logements par niveau de priorité.
   - Comparaison des taux de passoires (Parc Néotoa : **0,39%** vs Parc privé ancien : **16,3%**).
2. **Cartographie Interactive (Ille-et-Vilaine - 35) :**
   - Vue Leaflet avec marqueurs géolocalisés pour les 332 communes du département.
   - Code couleur par priorité d'intervention :
     - 🔴 **Priorité 1 — Rénover :** Passoires F/G avérées par DPE (à traiter avant 2028).
     - 🟡 **Priorité 2 — Diagnostiquer :** Bâtiments anciens sans DPE avec passoires attendues.
     - 🟢 **Priorité 3 — Conforme / Récent :** Bâtiments récents ou étiquetés A-D.
3. **Tableau Interactif Synchronisé :**
   - Recherche textuelle, tri par commune, filtres par priorité et centrage dynamique de la carte.
4. **Simulateur / Prédicteur de Risque DPE 2027 :**
   - Modèle de Machine Learning (*HistGradientBoostingClassifier*, AUC ~0.90) entraîné sur plus de 232 000 DPE réels.
   - Évaluation instantanée du risque pour n'importe quel bâtiment selon l'année de construction, l'énergie de chauffage, la surface et les matériaux.
   - Indication du statut légal et des recommandations de travaux (audit, isolation, pompe à chaleur).
5. **Synthèse Stratégique & Graphiques :**
   - Analyse comparative des passoires et classement des communes prioritaires.

---

## 🛠️ Stack Technique

- **Backend :** Python 3.10+, FastAPI, Pandas, PyArrow, Scikit-Learn, Pydantic, Uvicorn.
- **Frontend :** React 18, TypeScript, Vite, Tailwind CSS, Leaflet, Recharts, Lucide React.
- **Données :** DPE ADEME (Open Data), Base de Données Nationale des Bâtiments (BDNB - CSTB), Fichiers fonciers / RPLS.

---

## 🚀 Guide d'Installation et de Démarrage

### Prérequis
- **Python 3.10+** (accessible via `python` ou `py`)
- **Node.js 18+** et **npm**

---

### Étape 1 — Démarrer le Backend (API Python)

1. Ouvrez un premier terminal et placez-vous dans le dossier `backend` :
   ```bash
   cd backend
   ```

2. Installez les dépendances Python :
   ```bash
   py -m pip install -r requirements.txt
   ```

3. Lancez le serveur FastAPI :
   ```bash
   py -m uvicorn app.main:app --reload --port 8000
   ```

- Le backend sera accessible sur : **http://localhost:8000**
- La documentation interactive Swagger est disponible sur : **http://localhost:8000/docs**

---

### Étape 2 — Démarrer le Frontend (React TypeScript)

1. Ouvrez un second terminal et placez-vous dans le dossier `frontend` :
   ```bash
   cd frontend
   ```

2. Installez les dépendances npm :
   ```bash
   npm install
   ```

3. Lancez le serveur de développement Vite :
   ```bash
   npm run dev
   ```

- L'application web est accessible sur : **http://localhost:5173**

---

## 📁 Structure du Projet

```text
├── backend/
│   ├── app/
│   │   ├── main.py              # Application FastAPI & routes API
│   │   ├── models/schemas.py     # Schémas de validation Pydantic
│   │   └── services/
│   │       ├── data_service.py   # Traitement des données & géocodage communes
│   │       └── ml_service.py     # Modèle ML de prédiction du risque DPE
│   ├── requirements.txt
│   └── README.md
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Navbar.tsx         # Barre de navigation
│   │   │   ├── KPICards.tsx       # Cartes d'indicateurs clés
│   │   │   ├── InteractiveMap.tsx # Carte Leaflet d'Ille-et-Vilaine
│   │   │   ├── CommunesTable.tsx  # Tableau filtrable des communes
│   │   │   ├── DPESimulator.tsx   # Simulateur prédictif individuel
│   │   │   └── ChartsView.tsx     # Graphiques d'analyse stratégique
│   │   ├── services/api.ts        # Client API REST
│   │   ├── types/index.ts         # Interfaces TypeScript
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── package.json
│   ├── vite.config.ts
│   └── README.md
├── data/
│   ├── notebooks/
│   │   └── nettoyage_BDD.ipynb    # Notebook de préparation et nettoyage
│   └── processed/
│       ├── estimation_passoires_par_commune.csv
│       ├── neotoa_priorites_par_commune.csv
│       ├── dpe_35_propre_cible2027.parquet
│       └── journal_nettoyage.csv
└── README.md
```
