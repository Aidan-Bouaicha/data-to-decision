import React from 'react';
import { Building2, LayoutDashboard, Calculator, Zap } from 'lucide-react';

interface NavbarProps {
  currentTab: 'dashboard' | 'simulator' | 'insights';
  setCurrentTab: (tab: 'dashboard' | 'simulator' | 'insights') => void;
}

export const Navbar: React.FC<NavbarProps> = ({ currentTab, setCurrentTab }) => {
  return (
    <header className="bg-slate-900 border-b border-slate-800 text-white sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center gap-3">
            <div className="bg-cyan-500/20 p-2 rounded-lg text-cyan-400 border border-cyan-500/30">
              <Zap className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-lg tracking-tight text-white">DPE 35</span>
                <span className="bg-cyan-500/10 text-cyan-400 text-xs px-2 py-0.5 rounded-full font-medium border border-cyan-500/30">
                  Data to Decision
                </span>
              </div>
              <p className="text-xs text-slate-400">Aide à la décision & Horizon 2027/2028 (OPH Néotoa)</p>
            </div>
          </div>

          <nav className="flex space-x-2">
            <button
              onClick={() => setCurrentTab('dashboard')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                currentTab === 'dashboard'
                  ? 'bg-cyan-600 text-white shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
            >
              <LayoutDashboard className="h-4 w-4" />
              <span>Dashboard & Carte</span>
            </button>

            <button
              onClick={() => setCurrentTab('simulator')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                currentTab === 'simulator'
                  ? 'bg-cyan-600 text-white shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Calculator className="h-4 w-4" />
              <span>Simulateur Risque DPE</span>
            </button>

            <button
              onClick={() => setCurrentTab('insights')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                currentTab === 'insights'
                  ? 'bg-cyan-600 text-white shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Building2 className="h-4 w-4" />
              <span>Synthèse Néotoa</span>
            </button>
          </nav>
        </div>
      </div>
    </header>
  );
};
