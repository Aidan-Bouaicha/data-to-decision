import React from 'react';
import { KPIs } from '../types';
import { Home, AlertTriangle, SearchCheck, Layers } from 'lucide-react';

interface KPICardsProps {
  kpis: KPIs | null;
}

export const KPICards: React.FC<KPICardsProps> = ({ kpis }) => {
  if (!kpis) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 animate-pulse">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-28 bg-slate-200 rounded-xl"></div>
        ))}
      </div>
    );
  }

  const { neotoa, departement } = kpis;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* 1. Volume total analysé & Couverture DPE */}
      <div className="bg-white p-5 rounded-xl border border-slate-200/90 shadow-xs flex flex-col justify-between">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-2xs font-bold text-slate-500 uppercase tracking-wider">Parc analysé Néotoa (35)</p>
            <h3 className="text-2xl font-black text-slate-900 mt-1">
              {neotoa.total_logements_35.toLocaleString()} <span className="text-xs font-normal text-slate-500">logements</span>
            </h3>
          </div>
          <div className="bg-eco-100 p-2.5 rounded-lg text-eco-800">
            <Home className="h-5 w-5" />
          </div>
        </div>
        <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-2xs">
          <span className="text-slate-600 font-medium">Couverture DPE : <strong>{neotoa.taux_couverture_dpe_pct}%</strong></span>
          <span className="text-slate-400">Sans DPE : {neotoa.taux_sans_dpe_pct}%</span>
        </div>
      </div>

      {/* 2. Logements à risque F/G & Proportion */}
      <div className="bg-white p-5 rounded-xl border border-red-200/90 bg-red-50/20 shadow-xs flex flex-col justify-between">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-2xs font-bold text-red-700 uppercase tracking-wider">Passoires à risque (F / G)</p>
            <h3 className="text-2xl font-black text-red-600 mt-1">
              {neotoa.passoires_connues_renover} <span className="text-xs font-normal text-slate-500">avérées</span>
            </h3>
          </div>
          <div className="bg-red-100 p-2.5 rounded-lg text-red-600">
            <AlertTriangle className="h-5 w-5" />
          </div>
        </div>
        <div className="mt-3 pt-2.5 border-t border-red-100/60 flex items-center justify-between text-2xs">
          <span className="text-red-700 font-bold">Taux Néotoa : {neotoa.taux_passoires_neotoa_pct}%</span>
          <span className="text-slate-500">Privé ancien : {departement.taux_passoires_prive_pct}%</span>
        </div>
      </div>

      {/* 3. Surface à rénover (m²) */}
      <div className="bg-white p-5 rounded-xl border border-slate-200/90 shadow-xs flex flex-col justify-between">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-2xs font-bold text-slate-500 uppercase tracking-wider">Surface totale à rénover</p>
            <h3 className="text-2xl font-black text-slate-900 mt-1">
              {Math.round(neotoa.surface_passoires_totale_m2).toLocaleString()} <span className="text-xs font-normal text-slate-500">m²</span>
            </h3>
          </div>
          <div className="bg-eco-100 p-2.5 rounded-lg text-eco-800">
            <Layers className="h-5 w-5" />
          </div>
        </div>
        <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-2xs">
          <span className="text-slate-600 font-medium">Dont {Math.round(neotoa.surface_passoires_connues_m2).toLocaleString()} m² avérés</span>
          <span className="text-slate-400">~68 m²/logt</span>
        </div>
      </div>

      {/* 4. Logements à auditer (P2 Diagnostiquer) */}
      <div className="bg-white p-5 rounded-xl border border-amber-200/90 bg-amber-50/20 shadow-xs flex flex-col justify-between">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-2xs font-bold text-amber-800 uppercase tracking-wider">Parc à diagnostiquer</p>
            <h3 className="text-2xl font-black text-amber-800 mt-1">
              {neotoa.logements_a_diagnostiquer.toLocaleString()} <span className="text-xs font-normal text-slate-500">logements</span>
            </h3>
          </div>
          <div className="bg-amber-100 p-2.5 rounded-lg text-amber-800">
            <SearchCheck className="h-5 w-5" />
          </div>
        </div>
        <div className="mt-3 pt-2.5 border-t border-amber-100/60 flex items-center justify-between text-2xs">
          <span className="text-amber-800 font-semibold">~{neotoa.passoires_attendues_estimees} passoires attendues</span>
          <span className="text-slate-500">Bâtiments &lt; 1975</span>
        </div>
      </div>
    </div>
  );
};
