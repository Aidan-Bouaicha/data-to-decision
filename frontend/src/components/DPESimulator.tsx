import React, { useState } from 'react';
import { predictDPERisk } from '../services/api';
import { PredictionResult } from '../types';
import { Calculator, AlertTriangle, CheckCircle, Sparkles, ArrowRight } from 'lucide-react';

export const DPESimulator: React.FC = () => {
  const [anneeConstruction, setAnneeConstruction] = useState<number>(1965);
  const [typeBatiment, setTypeBatiment] = useState<string>('maison');
  const [energieChauffage, setEnergieChauffage] = useState<string>('fioul');
  const [surfaceHabitable, setSurfaceHabitable] = useState<number>(85);
  const [materiauMurs, setMateriauMurs] = useState<string>('pierre');

  const [loading, setLoading] = useState<boolean>(false);
  const [result, setResult] = useState<PredictionResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handlePredict = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const data = await predictDPERisk({
        annee_construction: anneeConstruction,
        type_batiment: typeBatiment,
        energie_chauffage: energieChauffage,
        surface_habitable: surfaceHabitable,
        materiau_murs: materiauMurs,
      });
      setResult(data);
    } catch (err: any) {
      setError(err.message || 'Erreur lors de la prédiction');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs">
        <div className="flex items-center gap-3 border-b border-slate-100 pb-4 mb-6">
          <div className="p-2 bg-cyan-100 text-cyan-800 rounded-lg">
            <Calculator className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Simulateur & Prédicteur de Risque Passoire Thermique (Règles 2027/2028)
            </h2>
            <p className="text-xs text-slate-500">
              Estimez la probabilité qu'un logement sans DPE soit classé <strong>F ou G</strong> avec la nouvelle formule 2027 et risque l'interdiction de location.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          {/* Formulaire de saisie */}
          <form onSubmit={handlePredict} className="md:col-span-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Année de construction du bien
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={1800}
                  max={2026}
                  value={anneeConstruction}
                  onChange={(e) => setAnneeConstruction(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:outline-hidden"
                  required
                />
                <span className="text-xs text-slate-500 whitespace-nowrap">
                  {anneeConstruction < 1975 ? '⚠️ Avant 1975' : '✅ Post-1975'}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Type de bâtiment
                </label>
                <select
                  value={typeBatiment}
                  onChange={(e) => setTypeBatiment(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:outline-hidden bg-white"
                >
                  <option value="maison">Maison individuelle</option>
                  <option value="appartement">Appartement en collectif</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Surface habitable (m²)
                </label>
                <input
                  type="number"
                  min={9}
                  max={450}
                  value={surfaceHabitable}
                  onChange={(e) => setSurfaceHabitable(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:outline-hidden"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Mode d'énergie principale de chauffage
              </label>
              <select
                value={energieChauffage}
                onChange={(e) => setEnergieChauffage(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:outline-hidden bg-white"
              >
                <option value="fioul">Fioul (Facteur GES très élevé)</option>
                <option value="électricité">Électricité (Baisse coef 1.7 en 2027)</option>
                <option value="gaz">Gaz naturel</option>
                <option value="bois">Bois / Granulés</option>
                <option value="réseau de chaleur">Réseau de chaleur urbain</option>
                <option value="autres">Autre énergie</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Matériau principal des murs (BDNB)
              </label>
              <select
                value={materiauMurs}
                onChange={(e) => setMateriauMurs(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:outline-hidden bg-white"
              >
                <option value="pierre">Pierre / Granit (Typique Bretagne)</option>
                <option value="brique">Brique / Agglo</option>
                <option value="béton">Béton / Béton armé</option>
                <option value="bois">Ossature bois</option>
                <option value="indéterminé">Non déterminé / Inconnu</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-4 flex items-center justify-center gap-2 py-2.5 px-4 bg-cyan-600 hover:bg-cyan-700 text-white font-semibold rounded-lg shadow-sm transition-colors text-sm disabled:opacity-50"
            >
              {loading ? (
                <span>Calcul de l'estimation en cours...</span>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  <span>Calculer le risque de passoire 2027</span>
                </>
              )}
            </button>
          </form>

          {/* Résultat de prédiction */}
          <div className="md:col-span-6 bg-slate-50 rounded-xl p-5 border border-slate-200 flex flex-col justify-center">
            {error && (
              <div className="p-3 bg-red-100 text-red-800 text-xs rounded-lg mb-3">
                {error}
              </div>
            )}

            {!result && !loading && (
              <div className="text-center text-slate-400 py-8">
                <Calculator className="h-12 w-12 mx-auto text-slate-300 mb-3 stroke-[1.5]" />
                <p className="text-sm font-medium text-slate-600">Simulez les caractéristiques du logement</p>
                <p className="text-xs text-slate-400 mt-1 max-w-xs mx-auto">
                  Le modèle de Gradient Boosting entraîné sur 232 000 DPE du département 35 évaluera le risque F/G pour 2027.
                </p>
              </div>
            )}

            {result && (
              <div className="space-y-4">
                {/* Score de probabilité */}
                <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                  <div>
                    <span className="text-xs font-semibold text-slate-500 uppercase">Probabilité Passoire 2027</span>
                    <div className="text-3xl font-extrabold text-slate-900 mt-0.5">
                      {result.probabilite_passoire_pct}%
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-xs text-slate-500">Classe estimée</span>
                    <div className={`text-2xl font-black px-3 py-1 rounded-lg inline-block ml-2 ${
                      result.badge_color === 'red' ? 'bg-red-600 text-white' :
                      result.badge_color === 'orange' ? 'bg-amber-500 text-white' : 'bg-emerald-600 text-white'
                    }`}>
                      {result.classe_estimee_2027}
                    </div>
                  </div>
                </div>

                {/* Statut légal */}
                <div className={`p-3.5 rounded-lg border text-xs ${
                  result.badge_color === 'red' ? 'bg-red-50 border-red-200 text-red-900' :
                  result.badge_color === 'orange' ? 'bg-amber-50 border-amber-200 text-amber-900' :
                  'bg-emerald-50 border-emerald-200 text-emerald-900'
                }`}>
                  <div className="font-bold flex items-center gap-1.5">
                    {result.badge_color === 'red' ? <AlertTriangle className="h-4 w-4 text-red-600" /> : <CheckCircle className="h-4 w-4 text-emerald-600" />}
                    {result.statut_legal}
                  </div>
                  <p className="mt-1 text-slate-700">
                    <strong>Recommandation :</strong> {result.action_recommandee}
                  </p>
                </div>

                {/* Facteurs d'impact identifiés */}
                <div>
                  <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                    Facteurs déterminants identifiés :
                  </h4>
                  <ul className="space-y-1.5">
                    {result.facteurs_impact.map((facteur, idx) => (
                      <li key={idx} className="text-xs text-slate-600 flex items-start gap-1.5">
                        <ArrowRight className="h-3.5 w-3.5 text-cyan-600 mt-0.5 shrink-0" />
                        <span>{facteur}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
