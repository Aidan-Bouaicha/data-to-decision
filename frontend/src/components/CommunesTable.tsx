import React, { useState } from 'react';
import { Commune } from '../types';
import { Search, ArrowUpDown, MapPin, Wrench, FileSearch } from 'lucide-react';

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
  const [filterPriorite, setFilterPriorite] = useState<string>('all');
  const [sortField, setSortField] = useState<'passoires_connues' | 'a_diagnostiquer' | 'logements' | 'taux'>('passoires_connues');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  const filteredCommunes = communes
    .filter((c) => {
      const matchSearch = c.nom.toLowerCase().includes(searchTerm.toLowerCase());
      if (!matchSearch) return false;
      if (viewMode === 'neotoa') {
        if (filterPriorite === 'renover') return c.neotoa_passoires_connues > 0;
        if (filterPriorite === 'diagnostiquer') return c.neotoa_a_diagnostiquer > 0 && c.neotoa_passoires_connues === 0;
        if (filterPriorite === 'conforme') return c.neotoa_passoires_connues === 0 && c.neotoa_a_diagnostiquer === 0 && c.neotoa_logements > 0;
        return c.neotoa_logements > 0; // par défaut seulement communes avec logements Néotoa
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

  const handleSort = (field: 'passoires_connues' | 'a_diagnostiquer' | 'logements' | 'taux') => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('desc');
    }
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-xs flex flex-col h-full overflow-hidden">
      {/* En-tête des filtres */}
      <div className="p-4 border-b border-slate-200 space-y-3">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex rounded-lg bg-slate-100 p-1 border border-slate-200">
            <button
              onClick={() => setViewMode('neotoa')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${
                viewMode === 'neotoa'
                  ? 'bg-white text-cyan-800 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Parc Néotoa ({communes.filter(c => c.neotoa_logements > 0).length} communes)
            </button>
            <button
              onClick={() => setViewMode('departement')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${
                viewMode === 'departement'
                  ? 'bg-white text-cyan-800 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Département 35 ({communes.length} communes)
            </button>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Rechercher une commune..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-cyan-500 focus:bg-white"
            />
          </div>
        </div>

        {viewMode === 'neotoa' && (
          <div className="flex items-center gap-2 pt-1 text-xs">
            <span className="text-slate-500 font-medium">Filtrer par priorité :</span>
            <button
              onClick={() => setFilterPriorite('all')}
              className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                filterPriorite === 'all'
                  ? 'bg-slate-800 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Toutes
            </button>
            <button
              onClick={() => setFilterPriorite('renover')}
              className={`px-2.5 py-1 rounded-full text-xs font-medium flex items-center gap-1 ${
                filterPriorite === 'renover'
                  ? 'bg-red-600 text-white'
                  : 'bg-red-50 text-red-700 hover:bg-red-100'
              }`}
            >
              <Wrench className="h-3 w-3" /> P1 - À rénover
            </button>
            <button
              onClick={() => setFilterPriorite('diagnostiquer')}
              className={`px-2.5 py-1 rounded-full text-xs font-medium flex items-center gap-1 ${
                filterPriorite === 'diagnostiquer'
                  ? 'bg-amber-600 text-white'
                  : 'bg-amber-50 text-amber-700 hover:bg-amber-100'
              }`}
            >
              <FileSearch className="h-3 w-3" /> P2 - À diagnostiquer
            </button>
          </div>
        )}
      </div>

      {/* Tableau scrollable */}
      <div className="overflow-x-auto max-h-[460px] overflow-y-auto divide-y divide-slate-100 text-xs">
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
                      Logements Néotoa <ArrowUpDown className="h-3 w-3" />
                    </div>
                  </th>
                  <th
                    className="py-2.5 px-3 cursor-pointer hover:bg-slate-100 text-red-600"
                    onClick={() => handleSort('passoires_connues')}
                  >
                    <div className="flex items-center gap-1">
                      P1 - Passoires à rénover <ArrowUpDown className="h-3 w-3" />
                    </div>
                  </th>
                  <th
                    className="py-2.5 px-3 cursor-pointer hover:bg-slate-100 text-amber-700"
                    onClick={() => handleSort('a_diagnostiquer')}
                  >
                    <div className="flex items-center gap-1">
                      P2 - À diagnostiquer <ArrowUpDown className="h-3 w-3" />
                    </div>
                  </th>
                  <th className="py-2.5 px-3">Passoires attendues</th>
                  <th className="py-2.5 px-3 text-right">Action</th>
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
                      Passoires F/G estimées <ArrowUpDown className="h-3 w-3" />
                    </div>
                  </th>
                  <th
                    className="py-2.5 px-3 cursor-pointer hover:bg-slate-100"
                    onClick={() => handleSort('taux')}
                  >
                    <div className="flex items-center gap-1">
                      Taux passoires (%) <ArrowUpDown className="h-3 w-3" />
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
                    isSelected ? 'bg-cyan-50/70 font-medium' : ''
                  }`}
                >
                  <td className="py-2.5 px-3 font-medium text-slate-800 flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-slate-400" />
                    <span>{commune.nom}</span>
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
                      <td className="py-2.5 px-3 font-semibold text-amber-700">
                        {commune.neotoa_a_diagnostiquer > 0 ? (
                          <span className="bg-amber-100 text-amber-900 px-2 py-0.5 rounded-full">
                            {commune.neotoa_a_diagnostiquer}
                          </span>
                        ) : (
                          <span className="text-slate-400 font-normal">0</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-slate-600 font-medium">
                        ~{commune.neotoa_passoires_attendues}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectCommune(commune);
                          }}
                          className="px-2.5 py-1 text-xs bg-slate-100 hover:bg-cyan-100 text-cyan-800 rounded-md transition-colors font-medium"
                        >
                          Voir carte
                        </button>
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
                              : 'bg-blue-100 text-blue-800'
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
                          className="px-2.5 py-1 text-xs bg-slate-100 hover:bg-cyan-100 text-cyan-800 rounded-md transition-colors font-medium"
                        >
                          Voir carte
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

      <div className="p-3 bg-slate-50 border-t border-slate-200 text-xs text-slate-500 flex justify-between items-center">
        <span>{filteredCommunes.length} communes affichées</span>
        <span className="italic">Cliquez sur une ligne pour centrer la carte</span>
      </div>
    </div>
  );
};
