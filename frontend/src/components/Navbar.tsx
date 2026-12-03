import React from 'react';
import { Building2, LayoutDashboard, Calculator, Leaf } from 'lucide-react';

interface NavbarProps {
  currentTab: 'dashboard' | 'simulator' | 'insights';
  setCurrentTab: (tab: 'dashboard' | 'simulator' | 'insights') => void;
}

export const Navbar: React.FC<NavbarProps> = ({ currentTab, setCurrentTab }) => {
  return (
    <header className="bg-[#1a5332] text-white sticky top-0 z-50 shadow-md border-b border-[#144227]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo & Identité Néotoa / DPE */}
          <div className="flex items-center gap-3">
            <div className="bg-white/15 p-2 rounded-lg text-white border border-white/20 shadow-xs">
              <Leaf className="h-5 w-5 text-emerald-300" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-lg tracking-tight text-white">
                  NÉOTOA <span className="text-emerald-300 font-semibold">&bull; DPE 35</span>
                </span>
                <span className="bg-emerald-950/60 text-emerald-200 text-2xs px-2 py-0.5 rounded-full font-medium border border-emerald-400/30">
                  Data to Decision
                </span>
              </div>
              <p className="text-2xs text-emerald-100/80">Stratégie Patrimoine &bull; Horizon 2027 / 2028</p>
            </div>
          </div>

          {/* Navigation par onglets */}
          <nav className="flex space-x-1 sm:space-x-2">
            <button
              onClick={() => setCurrentTab('dashboard')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-all ${
                currentTab === 'dashboard'
                  ? 'bg-white text-[#1a5332] shadow-sm'
                  : 'text-white/85 hover:text-white hover:bg-white/10'
              }`}
            >
              <LayoutDashboard className="h-4 w-4" />
              <span>Dashboard &amp; Carte</span>
            </button>

            <button
              onClick={() => setCurrentTab('simulator')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-all ${
                currentTab === 'simulator'
                  ? 'bg-white text-[#1a5332] shadow-sm'
                  : 'text-white/85 hover:text-white hover:bg-white/10'
              }`}
            >
              <Calculator className="h-4 w-4" />
              <span>Simulateur Risque DPE</span>
            </button>

            <button
              onClick={() => setCurrentTab('insights')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-all ${
                currentTab === 'insights'
                  ? 'bg-white text-[#1a5332] shadow-sm'
                  : 'text-white/85 hover:text-white hover:bg-white/10'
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
