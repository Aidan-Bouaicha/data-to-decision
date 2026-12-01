import { KPIs, Commune, PredictionRequest, PredictionResult } from '../types';

const API_BASE = '/api';

export async function fetchKPIs(): Promise<KPIs> {
  const res = await fetch(`${API_BASE}/kpis`);
  if (!res.ok) {
    throw new Error('Erreur lors du chargement des KPIs');
  }
  return res.json();
}

export async function fetchCommunes(search?: string, priorite?: string): Promise<Commune[]> {
  const params = new URLSearchParams();
  if (search) params.append('search', search);
  if (priorite) params.append('priorite', priorite);

  const res = await fetch(`${API_BASE}/communes?${params.toString()}`);
  if (!res.ok) {
    throw new Error('Erreur lors du chargement des communes');
  }
  return res.json();
}

export async function predictDPERisk(payload: PredictionRequest): Promise<PredictionResult> {
  const res = await fetch(`${API_BASE}/predict`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error('Erreur lors du calcul de la prédiction');
  }
  return res.json();
}
