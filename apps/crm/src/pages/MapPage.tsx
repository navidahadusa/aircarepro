import { Help } from '../components/Help';
import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { list, supabase, type Staff, type TechLocation } from '../lib/db';

const ago = (iso: string) => {
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : `${Math.round(m / 60)} h ago`;
};

/** Admin-only map of each technician's last shared position. Refreshes every 30 seconds. */
export default function MapPage() {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const layer = useRef<L.LayerGroup | null>(null);
  const [rows, setRows] = useState<(TechLocation & { staff?: Staff })[]>([]);
  const [err, setErr] = useState('');

  useEffect(() => {
    if (!el.current || map.current) return;
    map.current = L.map(el.current).setView([41.95, -87.72], 11);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap contributors' }).addTo(map.current);
    layer.current = L.layerGroup().addTo(map.current);
    return () => { map.current?.remove(); map.current = null; };
  }, []);

  useEffect(() => {
    const load = async () => {
      try {
        const [locs, staff] = await Promise.all([list<TechLocation>('tech_locations'), list<Staff>('staff')]);
        const byId = Object.fromEntries(staff.map((s) => [s.id, s]));
        const r = locs.map((l) => ({ ...l, staff: byId[l.staff_id] }));
        setRows(r);
        layer.current?.clearLayers();
        for (const x of r) {
          L.circleMarker([x.lat, x.lng], { radius: 10, color: '#fff', weight: 2, fillColor: x.staff?.color ?? '#1565d0', fillOpacity: 1 })
            .bindTooltip(`${x.staff?.full_name ?? 'Tech'} · ${ago(x.recorded_at)}`, { permanent: true, direction: 'top', offset: [0, -10] })
            .addTo(layer.current!);
        }
        if (r.length && map.current) map.current.fitBounds(L.latLngBounds(r.map((x) => [x.lat, x.lng])), { maxZoom: 13, padding: [40, 40] });
      } catch (e) { setErr((e as Error).message); }
    };
    load();
    const t = setInterval(load, 30_000);
    return () => clearInterval(t);
  }, []);

  return (
    <section>
      <div className="bar"><h1>Technician map</h1></div>
      <Help>Where each technician was last seen. Updates every 30 seconds while they have the app open.</Help>
      {err && <p className="err" role="alert">{err}</p>}
      <div ref={el} className="map" role="region" aria-label="Map of technicians" />
      <ul className="list compact">
        {rows.map((r) => (
          <li key={r.staff_id}><a href={`https://maps.google.com/?q=${r.lat},${r.lng}`} target="_blank" rel="noopener">
            <strong style={{ color: r.staff?.color }}>● {r.staff?.full_name ?? 'Tech'}</strong><span>{ago(r.recorded_at)}{r.accuracy ? ` · ±${Math.round(r.accuracy)} m` : ''}</span>
          </a></li>
        ))}
        {!rows.length && <li className="empty">No locations yet. Technicians share their position while the CRM is open on their phone.</li>}
      </ul>
      {!supabase && <p className="hint">Demo mode shows only this browser's data.</p>}
      <p className="hint">Positions update while each technician has the CRM open. Background tracking (phone locked) needs the installable app, planned for a later phase.</p>
    </section>
  );
}
