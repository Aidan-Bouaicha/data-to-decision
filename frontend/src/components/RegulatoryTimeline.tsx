import React from 'react';
import { CalendarItem, KPIs } from '../types';
import { Calendar, ShieldCheck, AlertCircle, Clock, ChevronRight } from 'lucide-react';

interface RegulatoryTimelineProps {
  kpis: KPIs;
}

export const RegulatoryTimeline: React.FC<RegulatoryTimelineProps> = ({ kpis }) => {
  const { calendrier_loi, neotoa } = kpis;
  const maturite = neotoa.evaluation_maturite;

  return (
    <div className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-xs space-y-4">
      {/* En-tête : Titre et Jauge de maturité Néotoa */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-eco-100 text-eco-800 rounded-lg">
            <Calendar className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Calendrier Loi Climat &amp; Résilience &bull; Trajectoire Réglementaire
            </h3>
            <p className="text-xs text-slate-500">
              Échéances d'interdiction de location et nouvelles règles DPE 2027
            </p>
          </div>
        </div>

        {/* Évaluation situation entreprise */}
        <div className="flex items-center gap-3 bg-eco-50/80 border border-eco-200/70 px-3.5 py-1.5 rounded-lg">
          <ShieldCheck className="h-4 w-4 text-eco-700 shrink-0" />
          <div className="text-xs">
            <span className="text-slate-500">Situation Néotoa : </span>
            <span className="font-bold text-eco-800">{maturite.statut}</span>
          </div>
        </div>
      </div>

      {/* Frise chronologique visuelle */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {calendrier_loi.map((etape: CalendarItem) => {
          let cardBg = "bg-slate-50 border-slate-200";
          let badgeBg = "bg-slate-200 text-slate-700";
          let icon = <Clock className="h-3.5 w-3.5 text-slate-500" />;

          if (etape.type === 'past') {
            cardBg = "bg-red-50/50 border-red-200/80";
            badgeBg = "bg-red-100 text-red-800";
            icon = <AlertCircle className="h-3.5 w-3.5 text-red-600" />;
          } else if (etape.type === 'current') {
            cardBg = "bg-eco-50/60 border-eco-200";
            badgeBg = "bg-eco-100 text-eco-800";
            icon = <ShieldCheck className="h-3.5 w-3.5 text-eco-700" />;
          } else if (etape.type === 'future_major') {
            cardBg = "bg-amber-50/60 border-amber-200";
            badgeBg = "bg-amber-100 text-amber-800";
            icon = <AlertCircle className="h-3.5 w-3.5 text-amber-600" />;
          }

          return (
            <div
              key={etape.annee}
              className={`p-3.5 rounded-lg border flex flex-col justify-between ${cardBg}`}
            >
              <div>
                <div className="flex items-center justify-between gap-1 mb-1.5">
                  <span className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                    {etape.annee}
                  </span>
                  <span className={`text-2xs px-2 py-0.5 rounded-full font-bold flex items-center gap-1 ${badgeBg}`}>
                    {icon}
                    {etape.statut}
                  </span>
                </div>
                <h4 className="text-xs font-bold text-slate-800 mb-1">{etape.titre}</h4>
                <p className="text-2xs text-slate-600 leading-relaxed mb-2">{etape.impact}</p>
              </div>

              <div className="pt-2 border-t border-slate-200/60 text-2xs text-slate-700 font-medium flex items-center gap-1">
                <ChevronRight className="h-3 w-3 text-eco-700 shrink-0" />
                <span>{etape.situation_neotoa}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
