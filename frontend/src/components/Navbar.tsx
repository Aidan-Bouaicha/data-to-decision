import React from 'react';
import { Building2, LayoutDashboard, Calculator, Leaf } from 'lucide-react';

interface NavbarProps {
  currentTab: 'dashboard' | 'simulator' | 'insights';
  setCurrentTab: (tab: 'dashboard' | 'simulator' | 'insights') => void;
}

export const Navbar: React.FC<NavbarProps> = ({ currentTab, setCurrentTab }) => {
  return (
    <header className="bg-white border-b border-slate-200/90 sticky top-0 z-50 shadow-2xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo & Identité Néotoa / DPE */}
          <div className="flex items-center gap-3">
            <div className="bg-eco-700 p-2 rounded-lg text-white shadow-xs">
              <Leaf className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-base tracking-tight text-slate-900">
                  NÉOTOA <span className="text-eco-700 font-bold">&bull; DPE 35</span>
                </span>
                <span className="bg-eco-100 text-eco-800 text-2xs px-2 py-0.5 rounded-full font-semibold border border-eco-200">
                  Aide à la Décision
                </span>
              </div>
              <p className="text-2xs text-slate-500">Stratégie Patrimoine &bull; Horizon 2027 / 2028</p>
            </div>
          </div>

          {/* Navigation par onglets */}
          <nav className="flex space-x-1 sm:space-x-2">
            <button
              onClick={() => setCurrentTab('dashboard')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all ${
                currentTab === 'dashboard'
                  ? 'bg-eco-800 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <LayoutDashboard className="h-4 w-4" />
              <span>Dashboard &amp; Carte</span>
            </button>

            <button
              onClick={() => setCurrentTab('simulator')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all ${
                currentTab === 'simulator'
                  ? 'bg-eco-800 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Calculator className="h-4 w-4" />
              <span>Simulateur Risque DPE</span>
            </button>

            <button
              onClick={() => setCurrentTab('insights')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all ${
                currentTab === 'insights'
                  ? 'bg-eco-800 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Building2 className="h-4 w-4" />
              <span>Synthèse &amp; Inaction</span>
            </button>
          </nav>
        </div>
      </div>
    </header>
  );
};
