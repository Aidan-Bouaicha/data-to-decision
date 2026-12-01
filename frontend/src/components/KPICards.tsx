import React from 'react';
import { KPIs } from '../types';
import { Home, AlertTriangle, SearchCheck, CheckCircle2, ShieldAlert, Calendar } from 'lucide-react';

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
    <div className="space-y-4">
      {/* Alerte contexte réglementaire */}
      <div className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200/80 rounded-xl p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="bg-amber-100 p-2 rounded-lg text-amber-700 mt-0.5 md:mt-0">
            <Calendar className="h-5 w-5" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-amber-900">
              Échéances loi Climat & Résilience et nouvelles règles DPE 2027
            </h4>
            <p className="text-xs text-amber-700 mt-0.5">
              Classe <strong>G interdite depuis 2025</strong> &bull; Classe <strong>F interdite au 1er janvier 2028</strong> &bull; 
              Facteur électricité abaissé à 1,7 en 2027.
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <span className="text-xs px-2.5 py-1 bg-white border border-amber-300 rounded-md font-semibold text-amber-800 shadow-xs">
            Dép. 35 : ~{departement.passoires_estimees_2027.toLocaleString()} passoires ({departement.taux_passoires_2027_pct}%)
          </span>
        </div>
      </div>

      {/* Cartes KPI Néotoa */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Parc Total Néotoa (35)</p>
            <h3 className="text-2xl font-bold text-slate-900 mt-1">
              {neotoa.total_logements_35.toLocaleString()}
            </h3>
            <p className="text-xs text-emerald-600 mt-1 flex items-center gap-1 font-medium">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {neotoa.taux_couverture_dpe_pct}% couverts par un DPE
            </p>
          </div>
          <div className="bg-blue-50 p-3 rounded-xl text-blue-600">
            <Home className="h-6 w-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-red-200 bg-red-50/20 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-red-600 uppercase tracking-wider">P1 - Passoires à rénover</p>
            <h3 className="text-2xl font-bold text-red-600 mt-1">
              {neotoa.passoires_connues_renover} <span className="text-sm font-normal text-slate-500">logements</span>
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Travaux prioritaires avant 2028
            </p>
          </div>
          <div className="bg-red-100 p-3 rounded-xl text-red-600">
            <AlertTriangle className="h-6 w-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-amber-200 bg-amber-50/20 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-amber-700 uppercase tracking-wider">P2 - À diagnostiquer</p>
            <h3 className="text-2xl font-bold text-amber-700 mt-1">
              {neotoa.logements_a_diagnostiquer.toLocaleString()} <span className="text-sm font-normal text-slate-500">logements</span>
            </h3>
            <p className="text-xs text-amber-800 mt-1 font-medium">
              ~{neotoa.passoires_attendues_estimees} passoires attendues
            </p>
          </div>
          <div className="bg-amber-100 p-3 rounded-xl text-amber-700">
            <SearchCheck className="h-6 w-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Taux global de passoires</p>
            <h3 className="text-2xl font-bold text-slate-900 mt-1">
              {neotoa.taux_passoires_neotoa_pct}%
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              vs {departement.taux_passoires_prive_pct}% dans le privé ancien
            </p>
          </div>
          <div className="bg-emerald-50 p-3 rounded-xl text-emerald-600">
            <ShieldAlert className="h-6 w-6" />
          </div>
        </div>
      </div>
    </div>
  );
};
