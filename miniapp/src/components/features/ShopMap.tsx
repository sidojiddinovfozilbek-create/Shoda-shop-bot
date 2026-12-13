'use client';

import { useEffect, useRef } from 'react';
import 'leaflet/dist/leaflet.css';
import type { Map as LeafletMap } from 'leaflet';
import type { ShopLocation } from '@/lib/locations';
import type { Lang } from '@/lib/types';

/** Ilova ichidagi xarita: barmoq bilan yaqinlashtirish/uzoqlashtirish, har manzilda belgi */
export default function ShopMap({ locations, lang, focusId }: { locations: ShopLocation[]; lang: Lang; focusId?: string | null }) {
  const box = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const points = locations.filter((l) => l.lat != null && l.lng != null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const L = (await import('leaflet')).default;
      if (cancelled || !box.current || mapRef.current) return;
      const map = L.map(box.current, { zoomControl: true, attributionControl: true, scrollWheelZoom: true });
      mapRef.current = map;
      map.attributionControl.setPrefix('Leaflet');
      // OpenStreetMap xaritasi: kalit va to'lov talab qilmaydi
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '© OpenStreetMap',
      }).addTo(map);
      const icon = L.divIcon({ className: 'map-pin', html: '<span class="map-pin-icon"></span>', iconSize: [40, 40], iconAnchor: [20, 38] });
      for (const p of points) {
        L.marker([p.lat as number, p.lng as number], { icon, title: p.name[lang] }).addTo(map).bindTooltip(p.name[lang], { direction: 'top', offset: [0, -36] });
      }
      if (points.length > 1) map.fitBounds(L.latLngBounds(points.map((p) => [p.lat as number, p.lng as number])), { padding: [48, 48] });
      else if (points.length === 1) map.setView([points[0].lat as number, points[0].lng as number], 16);
      else map.setView([41.3111, 69.2797], 12);
    })();
    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Manzil kartasi bosilganda xarita o'sha joyga suriladi
  useEffect(() => {
    const p = points.find((x) => x.id === focusId);
    if (p && mapRef.current) mapRef.current.flyTo([p.lat as number, p.lng as number], 16, { duration: 0.6 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusId]);

  return <div ref={box} className="shop-map" />;
}
