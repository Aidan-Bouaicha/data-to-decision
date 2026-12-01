import React, { useEffect, useState } from 'react';
import { Navbar } from './components/Navbar';
import { KPICards } from './components/KPICards';
import { CommunesTable } from './components/CommunesTable';
import { InteractiveMap } from './components/InteractiveMap';
import { DPESimulator } from './components/DPESimulator';
import { ChartsView } from './components/ChartsView';
import { fetchKPIs, fetchCommunes } from './services/api';
import { KPIs, Commune } from './types';
import { AlertCircle, RefreshCw } from 'lucide-react';

export const App: React.FC = () => {
  const [currentTab, setCurrentTab] = useState<'dashboard' | 'simulator' | 'insights'>('dashboard');
  const [kpis, setKpis] = useState<KPIs | null>(null);
  const [communes, setCommunes] = useState<Commune[]>([]);
  const [selectedCommune, setSelectedCommune] = useState<Commune | null>(null);
  const [viewMode, setViewMode] = useState<'neotoa' | 'departement'>('neotoa');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [kpisData, communesData] = await Promise.all([
        fetchKPIs(),
        fetchCommunes()
      ]);
      setKpis(kpisData);
      setCommunes(communesData);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Impossible de charger les données depuis l\'API.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar currentTab={currentTab} setCurrentTab={setCurrentTab} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {isLoading && !kpis && (
          <div className="flex items-center justify-center py-20 text-slate-500">
            <RefreshCw className="h-6 w-6 animate-spin text-cyan-600 mr-2" />
            <span className="text-sm font-medium">Chargement des données DPE &amp; Néotoa...</span>
          </div>
        )}

        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 text-red-800 p-4 rounded-xl flex items-center justify-between">
            <div className="flex items-center gap-3">
              <AlertCircle className="h-5 w-5 text-red-600 shrink-0" />
              <p className="text-sm font-medium">{error}</p>
            </div>
            <button
              onClick={loadData}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold rounded-lg transition-colors"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Réessayer
            </button>
          </div>
        )}

        {currentTab === 'dashboard' && (
          <div className="space-y-6">
            <KPICards kpis={kpis} />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Carte interactive */}
              <div className="lg:col-span-7">
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
                    Cartographie interactive — {viewMode === 'neotoa' ? 'Priorités Néotoa' : 'Département 35'}
                  </h3>
                  {selectedCommune && (
                    <span className="text-xs bg-cyan-100 text-cyan-800 px-2.5 py-0.5 rounded-full font-medium">
                      Sélectionnée : {selectedCommune.nom}
                    </span>
                  )}
                </div>
                <InteractiveMap
                  communes={communes}
                  selectedCommune={selectedCommune}
                  onSelectCommune={setSelectedCommune}
                  viewMode={viewMode}
                />
              </div>

              {/* Tableau interactif */}
              <div className="lg:col-span-5 h-[540px]">
                <CommunesTable
                  communes={communes}
                  selectedCommune={selectedCommune}
                  onSelectCommune={setSelectedCommune}
                  viewMode={viewMode}
                  setViewMode={setViewMode}
                />
              </div>
            </div>
          </div>
        )}

        {currentTab === 'simulator' && (
          <DPESimulator />
        )}

        {currentTab === 'insights' && (
          <ChartsView kpis={kpis} communes={communes} />
        )}
      </main>

      <footer className="bg-white border-t border-slate-200 py-4 text-center text-xs text-slate-500">
        <p>Projet Data to Decision &bull; Analyse DPE Ille-et-Vilaine (35) &bull; Sources : ADEME, BDNB (CSTB), DGFiP</p>
      </footer>
    </div>
  );
};
export default App;
