export interface CalendarItem {
  annee: string;
  titre: string;
  statut: string;
  type: 'past' | 'current' | 'future_major' | 'future_long';
  impact: string;
  situation_neotoa: string;
}

export interface DPEClassDistribution {
  classe: string;
  part_pct: number;
  volume: number;
  color: string;
}

export interface InactionImpact {
  perte_loyers_annuelle_2025_euros: number;
  perte_loyers_annuelle_2028_euros: number;
  perte_loyers_annuelle_2034_euros: number;
  cout_travaux_estime_euros: number;
  retour_sur_investissement_ans: number;
  analyse: string;
}

export interface KPIs {
  departement: {
    nom: string;
    total_communes: number;
    total_logements_anciens: number;
    passoires_estimees_2027: number;
    taux_passoires_2027_pct: number;
    taux_passoires_prive_pct: number;
  };
  neotoa: {
    total_logements_35: number;
    passoires_connues_renover: number;
    logements_a_diagnostiquer: number;
    logements_sans_dpe_total: number;
    passoires_attendues_estimees: number;
    taux_passoires_neotoa_pct: number;
    taux_couverture_dpe_pct: number;
    taux_sans_dpe_pct: number;
    surface_passoires_connues_m2: number;
    surface_passoires_totale_m2: number;
    evaluation_maturite: {
      statut: string;
      niveau: string;
      color: string;
      diagnostic_texte: string;
    };
  };
  calendrier_loi: CalendarItem[];
  repartition_dpe_neotoa: DPEClassDistribution[];
  impact_inaction: InactionImpact;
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
  surface_a_renover_m2: number;
  statut_recommande: string;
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
