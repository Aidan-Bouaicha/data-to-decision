import React from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Cell
} from 'recharts';
import { KPIs, Commune } from '../types';
import { TrendingUp } from 'lucide-react';

interface ChartsViewProps {
  kpis: KPIs | null;
  communes: Commune[];
}

export const ChartsView: React.FC<ChartsViewProps> = ({ kpis: _kpis, communes }) => {
  // Données comparatives des taux de passoires
  const comparisonData = [
    { name: 'DPE Dép. 35 (connus)', taux: 11.7, fill: '#94a3b8' },
    { name: 'Parc 35 entier (estimé)', taux: 14.9, fill: '#64748b' },
    { name: 'Parc 35 privé ancien', taux: 16.3, fill: '#475569' },
    { name: 'Parc Néotoa (35)', taux: 0.39, fill: '#0284c7' },
  ];

  // Top 10 communes Néotoa
  const topNeotoa = communes
    .filter((c) => c.neotoa_logements > 0)
    .sort((a, b) => (b.neotoa_passoires_connues + b.neotoa_passoires_attendues) - (a.neotoa_passoires_connues + a.neotoa_passoires_attendues))
    .slice(0, 8)
    .map((c) => ({
      nom: c.nom,
      renover: c.neotoa_passoires_connues,
      diagnostiquer_attendues: c.neotoa_passoires_attendues,
    }));

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Synthèse Métier & Recommandations */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs">
        <h3 className="text-lg font-bold text-slate-900 mb-2 flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-cyan-600" />
          Synthèse Stratégique pour le Responsable Patrimoine Néotoa
        </h3>
        <p className="text-xs text-slate-600 leading-relaxed">
          L'analyse croisée des DPE ADEME et des données BDNB/RPLS permet de formuler des conclusions claires pour la gouvernance du parc :
        </p>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
          <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl">
            <h4 className="font-bold text-xs text-emerald-900 uppercase">1. Risque global maîtrisé</h4>
            <p className="text-xs text-emerald-800 mt-1">
              Avec seulement <strong>0,39% de passoires thermiques</strong> (soit ~66 logements F/G avérés), le parc Néotoa est nettement plus performant que le parc privé ancien (16,3%). L'hypothèse des 20% est rejetée.
            </p>
          </div>

          <div className="p-4 bg-red-50 border border-red-200 rounded-xl">
            <h4 className="font-bold text-xs text-red-900 uppercase">2. Action ciblée P1 - Rénovation</h4>
            <p className="text-xs text-red-800 mt-1">
              La priorité absolue consiste à traiter les <strong>66 passoires identifiées</strong> (dont les étiquettes G déjà frappées d'interdiction de location, puis les F avant 2028).
            </p>
          </div>

          <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl">
            <h4 className="font-bold text-xs text-amber-900 uppercase">3. Action ciblée P2 - Diagnostic</h4>
            <p className="text-xs text-amber-800 mt-1">
              Concentrer la réalisation des <strong>1 321 DPE manquants</strong> sur les bâtiments anciens prioritaires (notamment à Rennes, Vitré, Saint-Jacques) où environ <strong>27 passoires résiduelles</strong> sont statistiquement attendues.
            </p>
          </div>
        </div>
      </div>

      {/* Graphiques */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Graphique 1: Taux comparés */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h4 className="font-bold text-sm text-slate-800">
              Part de passoires F/G (Règles 2027) par périmètre
            </h4>
            <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-sm">Logements &lt; 1975</span>
          </div>

          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparisonData} margin={{ top: 20, right: 20, left: -10, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis unit="%" domain={[0, 22]} tick={{ fontSize: 11 }} />
                <Tooltip
                  formatter={(value: any) => [`${value}%`, 'Taux de passoires 2027']}
                  contentStyle={{ borderRadius: '8px', fontSize: '12px' }}
                />
                <Bar dataKey="taux" radius={[6, 6, 0, 0]}>
                  {comparisonData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="text-2xs text-slate-400 text-center mt-2">
            Seuil réglementaire d'alerte initial : 20.0%
          </p>
        </div>

        {/* Graphique 2: Top Communes Néotoa */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h4 className="font-bold text-sm text-slate-800">
              Top Communes Néotoa : Répartition Rénovation vs Diagnostic
            </h4>
            <span className="text-xs bg-cyan-100 text-cyan-800 px-2 py-0.5 rounded-sm">Logements concernés</span>
          </div>

          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topNeotoa} layout="vertical" margin={{ top: 10, right: 30, left: 40, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="nom" tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ borderRadius: '8px', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                <Bar dataKey="renover" name="Passoires à rénover (P1)" fill="#ef4444" stackId="a" radius={[0, 0, 0, 0]} />
                <Bar dataKey="diagnostiquer_attendues" name="Passoires estimées sans DPE (P2)" fill="#f59e0b" stackId="a" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
