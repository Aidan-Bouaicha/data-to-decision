import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import { Commune } from '../types';

interface InteractiveMapProps {
  communes: Commune[];
  selectedCommune: Commune | null;
  onSelectCommune: (commune: Commune) => void;
  viewMode: 'neotoa' | 'departement';
}

export const InteractiveMap: React.FC<InteractiveMapProps> = ({
  communes,
  selectedCommune,
  onSelectCommune,
  viewMode
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  // Initialisation de la carte
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    // Centré sur l'Ille-et-Vilaine (Rennes)
    const map = L.map(mapContainerRef.current, {
      center: [48.1173, -1.6778],
      zoom: 9,
      minZoom: 8,
      maxZoom: 15
    });

    L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
      subdomains: 'abcd',
      maxZoom: 19
    }).addTo(map);

    const layerGroup = L.layerGroup().addTo(map);
    layerGroupRef.current = layerGroup;
    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  // Mise à jour des marqueurs quand les communes ou le viewMode changent
  useEffect(() => {
    if (!mapInstanceRef.current || !layerGroupRef.current) return;

    layerGroupRef.current.clearLayers();

    communes.forEach((commune) => {
      if (!commune.lat || !commune.lng) return;

      let color = '#3b82f6'; // default blue
      let radius = 6;
      let fillOpacity = 0.7;

      if (viewMode === 'neotoa') {
        if (commune.neotoa_passoires_connues > 0) {
          color = '#ef4444'; // Red - P1 Rénover
          radius = Math.max(8, Math.min(22, 7 + commune.neotoa_passoires_connues * 0.8));
          fillOpacity = 0.85;
        } else if (commune.neotoa_a_diagnostiquer > 0) {
          color = '#f59e0b'; // Amber - P2 Diagnostiquer
          radius = Math.max(6, Math.min(18, 5 + Math.sqrt(commune.neotoa_a_diagnostiquer)));
          fillOpacity = 0.75;
        } else if (commune.neotoa_logements > 0) {
          color = '#10b981'; // Green - P3 Conforme
          radius = 5;
          fillOpacity = 0.5;
        } else {
          return; // Ne pas afficher sur la vue Néotoa si Néotoa n'y a pas de logements
        }
      } else {
        // Vue globale Département
        const part = commune.part_passoires_global_pct;
        if (part >= 18) {
          color = '#b91c1c'; // Rouge foncé
        } else if (part >= 14) {
          color = '#f97316'; // Orange
        } else {
          color = '#3b82f6'; // Bleu
        }
        radius = Math.max(5, Math.min(20, Math.sqrt(commune.passoires_estimees_global) * 0.8));
      }

      const circle = L.circleMarker([commune.lat, commune.lng], {
        radius,
        fillColor: color,
        color: '#ffffff',
        weight: 1.5,
        opacity: 1,
        fillOpacity
      });

      const popupContent = `
        <div style="font-family: inherit; min-width: 200px;">
          <h4 style="margin: 0 0 6px 0; font-size: 14px; font-weight: bold; color: #0f172a;">${commune.nom}</h4>
          ${viewMode === 'neotoa' ? `
            <div style="font-size: 12px; line-height: 1.4; color: #334155;">
              <p style="margin: 2px 0;"><strong>Logements Néotoa :</strong> ${commune.neotoa_logements}</p>
              <p style="margin: 2px 0; color: #dc2626;"><strong>Passoires à rénover :</strong> ${commune.neotoa_passoires_connues}</p>
              <p style="margin: 2px 0; color: #d97706;"><strong>Logements à diagnostiquer :</strong> ${commune.neotoa_a_diagnostiquer}</p>
              <p style="margin: 2px 0;"><strong>Passoires estimées sans DPE :</strong> ${commune.neotoa_passoires_attendues}</p>
              <div style="margin-top: 6px; padding: 4px 8px; border-radius: 4px; background: ${
                commune.neotoa_passoires_connues > 0 ? '#fee2e2; color: #991b1b;' :
                commune.neotoa_a_diagnostiquer > 0 ? '#fef3c7; color: #92400e;' : '#d1fae5; color: #065f46;'
              } font-weight: 600; text-align: center;">
                ${commune.priorite_neotoa}
              </div>
            </div>
          ` : `
            <div style="font-size: 12px; line-height: 1.4; color: #334155;">
              <p style="margin: 2px 0;"><strong>Logements anciens (<1975) :</strong> ${Math.round(commune.total_logements_anciens)}</p>
              <p style="margin: 2px 0; color: #dc2626;"><strong>Passoires F/G estimées :</strong> ${commune.passoires_estimees_global}</p>
              <p style="margin: 2px 0;"><strong>Taux de passoires :</strong> <strong>${commune.part_passoires_global_pct}%</strong></p>
            </div>
          `}
        </div>
      `;

      circle.bindPopup(popupContent);
      circle.on('click', () => {
        onSelectCommune(commune);
      });

      circle.addTo(layerGroupRef.current!);
    });
  }, [communes, viewMode, onSelectCommune]);

  // Centrage si une commune est sélectionnée depuis le tableau
  useEffect(() => {
    if (selectedCommune && mapInstanceRef.current && selectedCommune.lat && selectedCommune.lng) {
      mapInstanceRef.current.setView([selectedCommune.lat, selectedCommune.lng], 12, {
        animate: true
      });
    }
  }, [selectedCommune]);

  return (
    <div className="relative w-full h-[460px] bg-white rounded-xl shadow-xs border border-slate-200/90 overflow-hidden">
      <div ref={mapContainerRef} className="w-full h-full" />
      
      {/* Légende flottante */}
      <div className="absolute bottom-4 left-4 z-[1000] bg-white/95 backdrop-blur-sm p-3.5 rounded-lg shadow-md border border-slate-200 text-xs">
        <p className="font-bold text-slate-800 mb-2">
          {viewMode === 'neotoa' ? 'Priorités d’action Néotoa' : 'Part de passoires départementales'}
        </p>
        {viewMode === 'neotoa' ? (
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="w-3.5 h-3.5 rounded-full bg-red-500 inline-block border border-white shadow-xs"></span>
              <span className="text-slate-700">P1 — Rénover (passoires F/G avérées)</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3.5 h-3.5 rounded-full bg-amber-500 inline-block border border-white shadow-xs"></span>
              <span className="text-slate-700">P2 — Diagnostiquer (bâtiments anciens sans DPE)</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3.5 h-3.5 rounded-full bg-emerald-500 inline-block border border-white shadow-xs"></span>
              <span className="text-slate-700">P3 — Conforme / Récent</span>
            </div>
          </div>
        ) : (
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="w-3.5 h-3.5 rounded-full bg-red-700 inline-block border border-white shadow-xs"></span>
              <span className="text-slate-700">&ge; 18% de passoires</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3.5 h-3.5 rounded-full bg-orange-500 inline-block border border-white shadow-xs"></span>
              <span className="text-slate-700">14% à 18% de passoires</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3.5 h-3.5 rounded-full bg-blue-500 inline-block border border-white shadow-xs"></span>
              <span className="text-slate-700">&lt; 14% de passoires</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
