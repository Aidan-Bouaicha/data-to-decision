import React from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell
} from 'recharts';
import { KPIs, Commune } from '../types';
import { TrendingUp, AlertOctagon, Euro, ShieldCheck } from 'lucide-react';

interface ChartsViewProps {
  kpis: KPIs | null;
  communes: Commune[];
}

export const ChartsView: React.FC<ChartsViewProps> = ({ kpis, communes: _communes }) => {
  if (!kpis) return null;

  const { repartition_dpe_neotoa, impact_inaction, neotoa } = kpis;

  // Données comparatives des taux de passoires
  const comparisonData = [
    { name: 'DPE Dép. 35 (connus)', taux: 11.7, fill: '#94a3b8' },
    { name: 'Parc 35 entier (estimé)', taux: 14.9, fill: '#64748b' },
    { name: 'Parc 35 privé ancien', taux: 16.3, fill: '#475569' },
    { name: 'Parc Néotoa (35)', taux: neotoa.taux_passoires_neotoa_pct, fill: '#1e5838' },
  ];

  // Données d'impact d'inaction (pertes annuelles cumulées)
  const inactionData = [
    {
      echeance: '2025 (Classe G)',
      perte_loyers: impact_inaction.perte_loyers_annuelle_2025_euros,
      logements: '~16 logements'
    },
    {
      echeance: '2028 (Classes F + G)',
      perte_loyers: impact_inaction.perte_loyers_annuelle_2028_euros,
      logements: '66 logements avérés'
    },
    {
      echeance: '2034 (Classes E + F + G)',
      perte_loyers: impact_inaction.perte_loyers_annuelle_2034_euros,
      logements: '~816 logements'
    }
  ];

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Synthèse Métier & Recommandations */}
      <div className="bg-white rounded-xl border border-slate-200/90 p-6 shadow-xs">
        <h3 className="text-base font-bold text-slate-900 mb-2 flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-eco-800" />
          Synthèse Stratégique &amp; Aide à la Décision Néotoa
        </h3>
        <p className="text-xs text-slate-600 leading-relaxed">
          Le croisement des DPE ADEME et de la Base de Données Nationale des Bâtiments (BDNB) permet d'établir des priorités d'investissement chiffrées :
        </p>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
          <div className="p-4 bg-eco-50/70 border border-eco-200/80 rounded-xl">
            <h4 className="font-bold text-xs text-eco-900 uppercase flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-eco-700" />
              1. Un parc sain (0,39% passoires)
            </h4>
            <p className="text-xs text-eco-900/90 mt-1.5 leading-relaxed">
              Le parc Néotoa compte plus de <strong>86% de logements classés A, B ou C</strong>. L'échéance 2028 concerne un volume très restreint de <strong>66 passoires avérées</strong> (~4 500 m²).
            </p>
          </div>

          <div className="p-4 bg-red-50/70 border border-red-200/80 rounded-xl">
            <h4 className="font-bold text-xs text-red-900 uppercase flex items-center gap-1.5">
              <AlertOctagon className="h-4 w-4 text-red-600" />
              2. Risque de gel locatif
            </h4>
            <p className="text-xs text-red-900/90 mt-1.5 leading-relaxed">
              En cas d'inaction, le gel des loyers des passoires F et G représenterait une perte annuelle sèche de <strong>{impact_inaction.perte_loyers_annuelle_2028_euros.toLocaleString()} € / an</strong> dès 2028.
            </p>
          </div>

          <div className="p-4 bg-amber-50/70 border border-amber-200/80 rounded-xl">
            <h4 className="font-bold text-xs text-amber-900 uppercase flex items-center gap-1.5">
              <Euro className="h-4 w-4 text-amber-700" />
              3. ROI &amp; Éco-prêt Logement Social
            </h4>
            <p className="text-xs text-amber-900/90 mt-1.5 leading-relaxed">
              Le coût moyen des travaux de rénovation thermique (~{impact_inaction.cout_travaux_estime_euros.toLocaleString()} €) est amorti en <strong>{impact_inaction.retour_sur_investissement_ans} ans</strong> grâce au maintien des recettes locatives.
            </p>
          </div>
        </div>
      </div>

      {/* Rangée 1 : Pyramide DPE A-G & Comparaison Départementale */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Pyramide DPE Néotoa */}
        <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200/90 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h4 className="font-bold text-sm text-slate-800">
                Répartition officielle du parc Néotoa par étiquette DPE
              </h4>
              <p className="text-2xs text-slate-500">20 712 logements diagnostiqués avec les règles 2027</p>
            </div>
            <span className="text-xs bg-eco-100 text-eco-800 font-bold px-2 py-0.5 rounded-md">
              76,8% couverts
            </span>
          </div>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={repartition_dpe_neotoa} margin={{ top: 10, right: 20, left: -10, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="classe" tick={{ fontSize: 12, fontWeight: 'bold' }} />
                <YAxis unit="%" tick={{ fontSize: 11 }} />
                <Tooltip
                  formatter={(value: any, _name: any, item: any) => [
                    `${value}% (${item.payload.volume.toLocaleString()} logements)`,
                    'Part du parc'
                  ]}
                  contentStyle={{ borderRadius: '8px', fontSize: '12px' }}
                />
                <Bar dataKey="part_pct" radius={[4, 4, 0, 0]}>
                  {repartition_dpe_neotoa.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 grid grid-cols-7 gap-1 text-center text-2xs font-semibold text-slate-600">
            {repartition_dpe_neotoa.map((c) => (
              <div key={c.classe} className="py-1 px-0.5 bg-slate-50 rounded-sm">
                <span className="block font-bold">{c.classe}</span>
                <span className="text-slate-500">{c.part_pct}%</span>
              </div>
            ))}
          </div>
        </div>

        {/* Taux comparés */}
        <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200/90 p-5 shadow-xs flex flex-col justify-between">
          <div className="mb-2">
            <h4 className="font-bold text-sm text-slate-800">
              Part de passoires F/G (&lt;1975)
            </h4>
            <p className="text-2xs text-slate-500">Comparaison Néotoa vs ensemble du département 35</p>
          </div>

          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparisonData} margin={{ top: 10, right: 10, left: -20, bottom: 25 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} angle={-15} textAnchor="end" />
                <YAxis unit="%" domain={[0, 20]} tick={{ fontSize: 11 }} />
                <Tooltip
                  formatter={(value: any) => [`${value}%`, 'Taux passoires 2027']}
                  contentStyle={{ borderRadius: '8px', fontSize: '12px' }}
                />
                <Bar dataKey="taux" radius={[4, 4, 0, 0]}>
                  {comparisonData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="text-2xs text-slate-400 text-center">
            Seuil d'alerte initial : 20.0% &bull; Néotoa : 0.39%
          </p>
        </div>
      </div>

      {/* Rangée 2 : Graphique d'impact financier de l'inaction */}
      <div className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h4 className="font-bold text-sm text-slate-800 flex items-center gap-2">
              <Euro className="h-4 w-4 text-red-600" />
              Impact Financier de l'Inaction — Pertes de loyers annuelles par échéance légale
            </h4>
            <p className="text-2xs text-slate-500">
              Simulation du manque à gagner locatif annuel si les logements interdits ne sont pas rénovés
            </p>
          </div>
          <div className="text-right">
            <span className="text-2xs text-slate-500">Coût global travaux estimé : </span>
            <span className="text-xs font-bold text-eco-800">{impact_inaction.cout_travaux_estime_euros.toLocaleString()} €</span>
          </div>
        </div>

        <div className="h-60">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={inactionData} margin={{ top: 15, right: 30, left: 30, bottom: 10 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
              <XAxis dataKey="echeance" tick={{ fontSize: 11, fontWeight: 'bold' }} />
              <YAxis
                unit=" €"
                tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`}
                tick={{ fontSize: 11 }}
              />
              <Tooltip
                formatter={(value: any, _name: any, item: any) => [
                  `${Number(value).toLocaleString()} € / an (${item.payload.logements})`,
                  'Perte de loyers annuelle'
                ]}
                contentStyle={{ borderRadius: '8px', fontSize: '12px' }}
              />
              <Bar dataKey="perte_loyers" name="Pertes de loyers annuelles" fill="#e23d28" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="mt-3 p-3 bg-slate-50 rounded-lg border border-slate-200 text-2xs text-slate-600">
          <strong>Analyse du modèle :</strong> {impact_inaction.analyse}
        </div>
      </div>
    </div>
  );
};
