import { useEffect, useRef, useState } from 'react';
import { saveLocation, type Staff } from './db';

/**
 * Technician location sharing (owner request 2026-12-06: admin sees where techs are).
 * Web limitation: the phone shares its position only while the CRM is open (screen on or app in front).
 * Background tracking needs the native app wrapper (later phase).
 * Techs share by default while signed in; anyone can turn it off/on with the toggle (stored on the device).
 * Employees must be told in writing that the work app shares location while open.
 */
const KEY = 'aircare-crm-share-location';
const EVERY_MS = 60_000;

export interface GpsState { on: boolean; status: string; enabled: boolean; setEnabled: (v: boolean) => void; jobId: string | null; setJobId: (id: string | null) => void }

export function useLocationSharing(me: Staff | null): GpsState {
  const [enabled, setEnabledState] = useState<boolean>(() => {
    try { const v = localStorage.getItem(KEY); return v === null ? true : v === '1'; } catch { return true; }
  });
  const [on, setOn] = useState(false);
  const [status, setStatus] = useState('Location sharing is off');
  const [jobId, setJobId] = useState<string | null>(null);
  const last = useRef(0);
  const jobRef = useRef<string | null>(null);
  jobRef.current = jobId;

  const setEnabled = (v: boolean) => { setEnabledState(v); try { localStorage.setItem(KEY, v ? '1' : '0'); } catch { /* blocked */ } };
  const shouldShare = !!me && me.active && me.role === 'tech' && enabled;

  useEffect(() => {
    if (!shouldShare || !('geolocation' in navigator)) { setOn(false); setStatus(!('geolocation' in navigator) ? 'This device has no GPS' : 'Location sharing is off'); return; }
    const id = navigator.geolocation.watchPosition(
      (pos) => {
        setOn(true);
        const now = Date.now();
        if (now - last.current < EVERY_MS) return;
        last.current = now;
        saveLocation({ staff_id: me!.id, lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: pos.coords.accuracy, job_id: jobRef.current, recorded_at: new Date().toISOString() })
          .then(() => setStatus('Sharing location with the office'))
          .catch((e) => setStatus('Location not saved: ' + e.message));
      },
      (err) => { setOn(false); setStatus(err.code === 1 ? 'Location permission denied on this phone' : 'Waiting for GPS…'); },
      { enableHighAccuracy: true, maximumAge: 30_000, timeout: 30_000 },
    );
    return () => navigator.geolocation.clearWatch(id);
  }, [shouldShare, me?.id]);

  return { on, status, enabled, setEnabled, jobId, setJobId };
}
