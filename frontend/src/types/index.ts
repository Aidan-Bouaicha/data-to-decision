export interface KPIs {
  departement: {
    nom: string;
    total_communes: number;
    total_logements_anciens: number;
    passoires_estimees_2027: number;
    taux_passoires_2027_pct: number;
    taux_passoires_prive_pct: number;
    echeances_legales: Record<string, string>;
  };
  neotoa: {
    total_logements_35: number;
    passoires_connues_renover: number;
    logements_a_diagnostiquer: number;
    passoires_attendues_estimees: number;
    taux_passoires_neotoa_pct: number;
    taux_couverture_dpe_pct: number;
  };
}

export interface Commune {
  nom: string;
  code_insee?: string;
  lat: number;
  lng: number;
  population?: number;
  total_logements_anciens: number;
  passoires_estimees_global: number;
  part_passoires_global_pct: number;
  neotoa_logements: number;
  neotoa_passoires_connues: number;
  neotoa_a_diagnostiquer: number;
  neotoa_passoires_attendues: number;
  priorite_neotoa: string;
}

export interface PredictionRequest {
  annee_construction: number;
  type_batiment: string;
  energie_chauffage: string;
  surface_habitable: number;
  materiau_murs?: string;
}

export interface PredictionResult {
  probabilite_passoire_pct: number;
  niveau_risque: string;
  classe_estimee_2027: string;
  statut_legal: string;
  badge_color: 'red' | 'orange' | 'green';
  action_recommandee: string;
  parametres_entree: {
    annee_construction: number;
    periode_estimee: string;
    type_batiment: string;
    energie_chauffage: string;
    surface_habitable_m2: number;
    materiau_murs?: string;
  };
  facteurs_impact: string[];
}
