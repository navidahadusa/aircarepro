import { useEffect, useState } from 'react';
import { list, save, type Staff, type TimeEntry } from '../lib/db';

export const minutes = (e: Pick<TimeEntry, 'start_at' | 'end_at'>) => Math.max(0, ((e.end_at ? new Date(e.end_at) : new Date()).getTime() - new Date(e.start_at).getTime()) / 60000);
export const hhmm = (m: number) => `${Math.floor(m / 60)}h ${String(Math.round(m % 60)).padStart(2, '0')}m`;

/** Clock in/out on a job: drive time and work time, per technician. */
export default function TimeClock({ jobId, me, staff }: { jobId: string; me: Staff | null; staff: Staff[] }) {
  const [entries, setEntries] = useState<TimeEntry[]>([]);
  const [err, setErr] = useState('');
  const [, tick] = useState(0);
  const load = () => list<TimeEntry>('time_entries', { eq: ['job_id', jobId], order: 'start_at', ascending: true }).then(setEntries).catch((x) => setErr(x.message));
  useEffect(() => { load(); const t = setInterval(() => tick((n) => n + 1), 30000); return () => clearInterval(t); }, [jobId]);

  const open = entries.find((e) => e.staff_id === me?.id && !e.end_at);
  async function start(kind: TimeEntry['kind']) {
    if (!me) return;
    try {
      const now = new Date().toISOString();
      if (open) await save('time_entries', { id: open.id, end_at: now });
      await save<Partial<TimeEntry>>('time_entries', { job_id: jobId, staff_id: me.id, kind, start_at: now, end_at: null });
      load();
    } catch (x) { setErr((x as Error).message); }
  }
  async function stop() { if (open) { await save('time_entries', { id: open.id, end_at: new Date().toISOString() }); load(); } }

  const name = (id: string) => staff.find((s) => s.id === id)?.full_name ?? 'Staff';
  const byPerson = Object.entries(entries.reduce<Record<string, { travel: number; work: number }>>((m, e) => {
    const r = m[e.staff_id] ?? { travel: 0, work: 0 }; r[e.kind] += minutes(e); m[e.staff_id] = r; return m;
  }, {}));

  return (
    <div>
      {err && <p className="err" role="alert">{err}</p>}
      <div className="row">
        <button type="button" className={open?.kind === 'travel' ? '' : 'ghost'} onClick={() => start('travel')}>Start drive</button>
        <button type="button" className={open?.kind === 'work' ? '' : 'ghost'} onClick={() => start('work')}>Start work</button>
        {open && <button type="button" className="ghost" onClick={stop}>Clock out ({hhmm(minutes(open))})</button>}
      </div>
      {!!byPerson.length && (
        <table className="lines small-table">
          <thead><tr><th>Technician</th><th className="num">Drive</th><th className="num">Work</th></tr></thead>
          <tbody>{byPerson.map(([id, t]) => <tr key={id}><td>{name(id)}</td><td className="num">{hhmm(t.travel)}</td><td className="num">{hhmm(t.work)}</td></tr>)}</tbody>
        </table>
      )}
    </div>
  );
}
