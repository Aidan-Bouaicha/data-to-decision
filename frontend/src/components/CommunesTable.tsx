import React, { useState } from 'react';
import { Commune } from '../types';
import { Search, ArrowUpDown, MapPin, Wrench, FileSearch, CheckCircle2, Download } from 'lucide-react';

interface CommunesTableProps {
  communes: Commune[];
  selectedCommune: Commune | null;
  onSelectCommune: (commune: Commune) => void;
  viewMode: 'neotoa' | 'departement';
  setViewMode: (mode: 'neotoa' | 'departement') => void;
}

export const CommunesTable: React.FC<CommunesTableProps> = ({
  communes,
  selectedCommune,
  onSelectCommune,
  viewMode,
  setViewMode
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatut, setFilterStatut] = useState<string>('all');
  const [sortField, setSortField] = useState<'passoires_connues' | 'a_diagnostiquer' | 'logements' | 'taux' | 'surface'>('passoires_connues');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  const filteredCommunes = communes
    .filter((c) => {
      const matchSearch = c.nom.toLowerCase().includes(searchTerm.toLowerCase());
      if (!matchSearch) return false;
      if (viewMode === 'neotoa') {
        if (filterStatut === 'renover') return c.statut_recommande === 'À rénover';
        if (filterStatut === 'auditer') return c.statut_recommande === 'À auditer';
        if (filterStatut === 'suivre') return c.statut_recommande === 'À suivre';
        return c.neotoa_logements > 0;
      }
      return true;
    })
    .sort((a, b) => {
      let valA = 0;
      let valB = 0;
      if (viewMode === 'neotoa') {
        if (sortField === 'passoires_connues') {
          valA = a.neotoa_passoires_connues;
          valB = b.neotoa_passoires_connues;
        } else if (sortField === 'a_diagnostiquer') {
          valA = a.neotoa_a_diagnostiquer;
          valB = b.neotoa_a_diagnostiquer;
        } else if (sortField === 'logements') {
          valA = a.neotoa_logements;
          valB = b.neotoa_logements;
        } else if (sortField === 'surface') {
          valA = a.surface_a_renover_m2;
          valB = b.surface_a_renover_m2;
        } else {
          valA = a.neotoa_passoires_attendues;
          valB = b.neotoa_passoires_attendues;
        }
      } else {
        if (sortField === 'logements') {
          valA = a.total_logements_anciens;
          valB = b.total_logements_anciens;
        } else if (sortField === 'taux') {
          valA = a.part_passoires_global_pct;
          valB = b.part_passoires_global_pct;
        } else {
          valA = a.passoires_estimees_global;
          valB = b.passoires_estimees_global;
        }
      }

      return sortOrder === 'desc' ? valB - valA : valA - valB;
    });

  const handleSort = (field: 'passoires_connues' | 'a_diagnostiquer' | 'logements' | 'taux' | 'surface') => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('desc');
    }
  };

  const exportCSV = () => {
    const headers = viewMode === 'neotoa'
      ? ['Commune', 'Code_INSEE', 'Logements_Neotoa', 'Passoires_a_renover_FG', 'Logements_a_auditer', 'Passoires_attendues_sans_DPE', 'Surface_a_renover_m2', 'Statut']
      : ['Commune', 'Code_INSEE', 'Logements_anciens_avant_1975', 'Passoires_FG_estimees', 'Part_passoires_pct'];

    const rows = filteredCommunes.map((c) => {
      if (viewMode === 'neotoa') {
        return [
          `"${c.nom}"`,
          c.code_insee || '',
          c.neotoa_logements,
          c.neotoa_passoires_connues,
          c.neotoa_a_diagnostiquer,
          c.neotoa_passoires_attendues,
          c.surface_a_renover_m2,
          `"${c.statut_recommande}"`
        ];
      } else {
        return [
          `"${c.nom}"`,
          c.code_insee || '',
          Math.round(c.total_logements_anciens),
          c.passoires_estimees_global,
          c.part_passoires_global_pct
        ];
      }
    });

    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + [headers.join(';'), ...rows.map(e => e.join(';'))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `dpe_35_${viewMode}_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200/90 shadow-xs flex flex-col h-full overflow-hidden">
      {/* En-tête des filtres et export */}
      <div className="p-4 border-b border-slate-200/90 space-y-3">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex rounded-lg bg-slate-100 p-1 border border-slate-200">
            <button
              onClick={() => setViewMode('neotoa')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${
                viewMode === 'neotoa'
                  ? 'bg-white text-eco-800 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Parc Néotoa ({communes.filter(c => c.neotoa_logements > 0).length} communes)
            </button>
            <button
              onClick={() => setViewMode('departement')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${
                viewMode === 'departement'
                  ? 'bg-white text-eco-800 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Département 35 ({communes.length} communes)
            </button>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-56">
              <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                placeholder="Rechercher une commune..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-eco-600 focus:bg-white"
              />
            </div>

            <button
              onClick={exportCSV}
              title="Exporter les données filtrées en CSV"
              className="flex items-center gap-1.5 px-3 py-1.5 bg-eco-50 hover:bg-eco-100 text-eco-800 border border-eco-300/80 rounded-lg text-xs font-bold transition-colors shadow-2xs whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5 text-eco-700" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {/* Boutons de filtre par statut */}
        {viewMode === 'neotoa' && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1 text-xs">
            <span className="text-slate-500 font-medium mr-1">Statut :</span>
            <button
              onClick={() => setFilterStatut('all')}
              className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                filterStatut === 'all'
                  ? 'bg-slate-800 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Tous
            </button>
            <button
              onClick={() => setFilterStatut('renover')}
              className={`px-2.5 py-1 rounded-full text-xs font-semibold flex items-center gap-1 ${
                filterStatut === 'renover'
                  ? 'bg-red-600 text-white'
                  : 'bg-red-50 text-red-700 hover:bg-red-100 border border-red-200'
              }`}
            >
              <Wrench className="h-3 w-3" /> À rénover
            </button>
            <button
              onClick={() => setFilterStatut('auditer')}
              className={`px-2.5 py-1 rounded-full text-xs font-semibold flex items-center gap-1 ${
                filterStatut === 'auditer'
                  ? 'bg-amber-600 text-white'
                  : 'bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200'
              }`}
            >
              <FileSearch className="h-3 w-3" /> À auditer
            </button>
            <button
              onClick={() => setFilterStatut('suivre')}
              className={`px-2.5 py-1 rounded-full text-xs font-semibold flex items-center gap-1 ${
                filterStatut === 'suivre'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200'
              }`}
            >
              <CheckCircle2 className="h-3 w-3" /> À suivre
            </button>
          </div>
        )}
      </div>

      {/* Tableau scrollable */}
      <div className="overflow-x-auto max-h-[440px] overflow-y-auto divide-y divide-slate-100 text-xs">
        <table className="w-full text-left border-collapse">
          <thead className="bg-slate-50 sticky top-0 z-10 text-slate-600 font-semibold border-b border-slate-200">
            <tr>
              <th className="py-2.5 px-3">Commune</th>
              {viewMode === 'neotoa' ? (
                <>
                  <th
                    className="py-2.5 px-3 cursor-pointer hover:bg-slate-100"
                    onClick={() => handleSort('logements')}
                  >
                    <div className="flex items-center gap-1">
                      Parc Néotoa <ArrowUpDown className="h-3 w-3" />
                    </div>
                  </th>
                  <th
                    className="py-2.5 px-3 cursor-pointer hover:bg-slate-100 text-red-600"
                    onClick={() => handleSort('passoires_connues')}
                  >
                    <div className="flex items-center gap-1">
                      Passoires F/G <ArrowUpDown className="h-3 w-3" />
                    </div>
                  </th>
                  <th
                    className="py-2.5 px-3 cursor-pointer hover:bg-slate-100 text-amber-800"
                    onClick={() => handleSort('a_diagnostiquer')}
                  >
                    <div className="flex items-center gap-1">
                      À auditer <ArrowUpDown className="h-3 w-3" />
                    </div>
                  </th>
                  <th
                    className="py-2.5 px-3 cursor-pointer hover:bg-slate-100 text-slate-700"
                    onClick={() => handleSort('surface')}
                  >
                    <div className="flex items-center gap-1">
                      Surface (m²) <ArrowUpDown className="h-3 w-3" />
                    </div>
                  </th>
                  <th className="py-2.5 px-3">Statut</th>
                </>
              ) : (
                <>
                  <th
                    className="py-2.5 px-3 cursor-pointer hover:bg-slate-100"
                    onClick={() => handleSort('logements')}
                  >
                    <div className="flex items-center gap-1">
                      Logements anciens (&lt;1975) <ArrowUpDown className="h-3 w-3" />
                    </div>
                  </th>
                  <th
                    className="py-2.5 px-3 cursor-pointer hover:bg-slate-100 text-red-600"
                    onClick={() => handleSort('passoires_connues')}
                  >
                    <div className="flex items-center gap-1">
                      Passoires estimées <ArrowUpDown className="h-3 w-3" />
                    </div>
                  </th>
                  <th
                    className="py-2.5 px-3 cursor-pointer hover:bg-slate-100"
                    onClick={() => handleSort('taux')}
                  >
                    <div className="flex items-center gap-1">
                      Taux risque FG <ArrowUpDown className="h-3 w-3" />
                    </div>
                  </th>
                  <th className="py-2.5 px-3 text-right">Action</th>
                </>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredCommunes.map((commune) => {
              const isSelected = selectedCommune?.nom === commune.nom;
              return (
                <tr
                  key={commune.nom}
                  onClick={() => onSelectCommune(commune)}
                  className={`hover:bg-slate-50 transition-colors cursor-pointer ${
                    isSelected ? 'bg-eco-50/70 font-medium' : ''
                  }`}
                >
                  <td className="py-2.5 px-3 font-medium text-slate-800 flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    <span className="truncate max-w-[130px]">{commune.nom}</span>
                  </td>

                  {viewMode === 'neotoa' ? (
                    <>
                      <td className="py-2.5 px-3 text-slate-600">{commune.neotoa_logements}</td>
                      <td className="py-2.5 px-3 font-bold text-red-600">
                        {commune.neotoa_passoires_connues > 0 ? (
                          <span className="bg-red-100 text-red-800 px-2 py-0.5 rounded-full">
                            {commune.neotoa_passoires_connues}
                          </span>
                        ) : (
                          <span className="text-slate-400 font-normal">0</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 font-semibold text-amber-800">
                        {commune.neotoa_a_diagnostiquer > 0 ? (
                          <span className="bg-amber-100 text-amber-900 px-2 py-0.5 rounded-full">
                            {commune.neotoa_a_diagnostiquer}
                          </span>
                        ) : (
                          <span className="text-slate-400 font-normal">0</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-slate-600 font-medium">
                        {commune.surface_a_renover_m2 > 0 ? `${Math.round(commune.surface_a_renover_m2)} m²` : '-'}
                      </td>
                      <td className="py-2.5 px-3">
                        <span
                          className={`px-2 py-0.5 rounded-full font-bold text-2xs whitespace-nowrap ${
                            commune.statut_recommande === 'À rénover'
                              ? 'bg-red-100 text-red-800'
                              : commune.statut_recommande === 'À auditer'
                              ? 'bg-amber-100 text-amber-900'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {commune.statut_recommande}
                        </span>
                      </td>
                    </>
                  ) : (
                    <>
                      <td className="py-2.5 px-3 text-slate-600">
                        {Math.round(commune.total_logements_anciens).toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 font-bold text-red-600">
                        {commune.passoires_estimees_global.toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3">
                        <span
                          className={`px-2 py-0.5 rounded-full font-semibold ${
                            commune.part_passoires_global_pct >= 18
                              ? 'bg-red-100 text-red-800'
                              : commune.part_passoires_global_pct >= 14
                              ? 'bg-orange-100 text-orange-800'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {commune.part_passoires_global_pct}%
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectCommune(commune);
                          }}
                          className="px-2.5 py-1 text-2xs bg-slate-100 hover:bg-eco-100 text-eco-800 rounded-md transition-colors font-semibold"
                        >
                          Carte
                        </button>
                      </td>
                    </>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="p-3 bg-slate-50 border-t border-slate-200/90 text-2xs text-slate-500 flex justify-between items-center">
        <span>{filteredCommunes.length} communes affichées</span>
        <span className="italic">Sélectionnez une ligne pour centrer la carte</span>
      </div>
    </div>
  );
};
