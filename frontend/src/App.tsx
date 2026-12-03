import React, { useEffect, useState } from 'react';
import { Navbar } from './components/Navbar';
import { RegulatoryTimeline } from './components/RegulatoryTimeline';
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
    <div className="min-h-screen flex flex-col bg-[#f3f6f4] font-sans text-slate-800">
      <Navbar currentTab={currentTab} setCurrentTab={setCurrentTab} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {isLoading && !kpis && (
          <div className="flex items-center justify-center py-20 text-slate-600">
            <RefreshCw className="h-6 w-6 animate-spin text-[#1a5332] mr-2" />
            <span className="text-sm font-semibold">Chargement des données DPE &amp; Néotoa...</span>
          </div>
        )}

        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 text-red-800 p-4 rounded-xl flex items-center justify-between shadow-xs">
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

        {currentTab === 'dashboard' && kpis && (
          <div className="space-y-6">
            {/* Frise chronologique & Statut d'urgence Néotoa */}
            <RegulatoryTimeline kpis={kpis} />

            {/* Cartes KPI enrichies */}
            <KPICards kpis={kpis} />

            {/* 1. Carte interactive en pleine largeur */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-2">
                  <span>Cartographie dynamique &mdash; {viewMode === 'neotoa' ? 'Priorités d’intervention Néotoa' : 'Département 35'}</span>
                </h3>
                {selectedCommune && (
                  <span className="text-2xs bg-emerald-100 text-[#1a5332] border border-emerald-300/80 px-2.5 py-0.5 rounded-full font-bold">
                    Commune sélectionnée : {selectedCommune.nom}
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

            {/* 2. Tableau interactif en dessous de la carte (pleine largeur) */}
            <div className="space-y-2 pt-2">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Détail par commune &amp; Plan d'action
                </h3>
              </div>
              <CommunesTable
                communes={communes}
                selectedCommune={selectedCommune}
                onSelectCommune={setSelectedCommune}
                viewMode={viewMode}
                setViewMode={setViewMode}
              />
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

      {/* Footer minimaliste épuré */}
      <footer className="bg-white border-t border-slate-200/80 py-3 text-2xs text-slate-400">
        <div className="max-w-7xl mx-auto px-4 flex items-center justify-between">
          <span className="font-semibold text-slate-600">Néotoa &bull; DPE 35</span>
          <span>Horizon 2027 / 2028</span>
        </div>
      </footer>
    </div>
  );
};
export default App;
