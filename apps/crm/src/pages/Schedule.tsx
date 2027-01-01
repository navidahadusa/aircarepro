import { Help } from '../components/Help';
import { QuickActions } from '../components/QuickActions';
import { useEffect, useMemo, useState } from 'react';
import { customerName, list, save, type Customer, type Job, type Staff } from '../lib/db';
import { isManager, useMe } from '../App';

const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
function startOfWeek(d: Date) { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; }
const time = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
const toLocal = (iso: string | null) => { if (!iso) return ''; const d = new Date(iso); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };

/** Schedule + dispatch board. Week view for the big picture; Day view with one column per technician for dispatching. */
export default function Schedule() {
  const me = useMe();
  const mgr = isManager(me);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [customers, setCustomers] = useState<Record<string, Customer>>({});
  const [staff, setStaff] = useState<Staff[]>([]);
  const [view, setView] = useState<'day' | 'week'>(() => { try { return (localStorage.getItem('crm-sched-view') as 'day' | 'week') || 'day'; } catch { return 'day'; } });
  const [day, setDay] = useState(() => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; });
  const [week, setWeek] = useState(startOfWeek(new Date()));
  const [err, setErr] = useState('');
  const [assign, setAssign] = useState<Record<string, { tech: string; at: string }>>({});

  const load = () => Promise.all([list<Job>('jobs', { order: 'scheduled_start', ascending: true }), list<Customer>('customers'), list<Staff>('staff')])
    .then(([j, c, s]) => { setJobs(j); setCustomers(Object.fromEntries(c.map((x) => [x.id, x]))); setStaff(s); })
    .catch((e) => setErr(e.message));
  useEffect(() => { load(); }, []);
  useEffect(() => { try { localStorage.setItem('crm-sched-view', view); } catch { /* ignore */ } }, [view]);

  const techs = staff.filter((s) => s.active && (s.role === 'tech' || s.role === 'admin'));
  const staffMap = Object.fromEntries(staff.map((s) => [s.id, s]));
  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => { const d = new Date(week); d.setDate(d.getDate() + i); return d; }), [week]);
  const unscheduled = jobs.filter((j) => !j.scheduled_start && j.status !== 'canceled' && j.status !== 'completed');
  const today = dayKey(new Date());
  const onDay = (k: string) => jobs.filter((j) => j.scheduled_start && dayKey(new Date(j.scheduled_start)) === k && j.status !== 'canceled');

  async function reassign(j: Job, techId: string) {
    try { await save('jobs', { id: j.id, tech_id: techId || null }); setJobs(jobs.map((x) => (x.id === j.id ? { ...x, tech_id: techId || null } : x))); }
    catch (x) { setErr((x as Error).message); }
  }
  async function scheduleJob(j: Job) {
    const a = assign[j.id];
    if (!a?.at) { setErr('Pick a date and time first.'); return; }
    try {
      const start = new Date(a.at); const end = new Date(start.getTime() + 2 * 3600000);
      await save('jobs', { id: j.id, tech_id: a.tech || null, scheduled_start: start.toISOString(), scheduled_end: end.toISOString(), status: 'scheduled' });
      setErr(''); load();
    } catch (x) { setErr((x as Error).message); }
  }
  const shiftDay = (n: number) => { const d = new Date(day); d.setDate(d.getDate() + n); setDay(d); };
  const shiftWeek = (n: number) => { const d = new Date(week); d.setDate(d.getDate() + n * 7); setWeek(d); };

  const card = (j: Job, withTechSelect: boolean) => {
    const t = j.tech_id ? staffMap[j.tech_id] : undefined;
    return (
      <div key={j.id} className={`slot s-${j.status}`} style={t ? { borderLeftColor: t.color } : undefined}>
        <a href={`#/job/${j.id}`}>
          <b>{time(j.scheduled_start!)}{j.scheduled_end ? `–${time(j.scheduled_end)}` : ''}</b>
          <span>{j.title}</span>
          <small>{customerName(customers[j.customer_id])}{customers[j.customer_id]?.city ? ` · ${customers[j.customer_id].city}` : ''}</small>
        </a>
        <QuickActions compact phone={customers[j.customer_id]?.phone} address={j.address} />
        {withTechSelect && mgr && (
          <select aria-label="Technician" value={j.tech_id ?? ''} onChange={(e) => reassign(j, e.target.value)}>
            <option value="">Unassigned</option>{techs.map((s) => <option key={s.id} value={s.id}>{s.full_name}</option>)}
          </select>
        )}
      </div>
    );
  };

  return (
    <section>
      <div className="bar">
        <h1>Schedule</h1>
        <div className="row">
          <div className="seg" role="group" aria-label="View">
            <button className={view === 'day' ? 'small' : 'ghost small'} onClick={() => setView('day')}>Day (dispatch)</button>
            <button className={view === 'week' ? 'small' : 'ghost small'} onClick={() => setView('week')}>Week</button>
          </div>
          {view === 'day' ? (
            <>
              <button className="ghost" onClick={() => shiftDay(-1)} aria-label="Previous day">←</button>
              <button className="ghost" onClick={() => { const d = new Date(); d.setHours(0, 0, 0, 0); setDay(d); }}>Today</button>
              <button className="ghost" onClick={() => shiftDay(1)} aria-label="Next day">→</button>
            </>
          ) : (
            <>
              <button className="ghost" onClick={() => shiftWeek(-1)} aria-label="Previous week">←</button>
              <button className="ghost" onClick={() => setWeek(startOfWeek(new Date()))}>This week</button>
              <button className="ghost" onClick={() => shiftWeek(1)} aria-label="Next week">→</button>
            </>
          )}
        </div>
      </div>
      <Help>{view === 'day' ? 'Dispatch board: one column per technician. Change a job\'s technician from its card; schedule waiting jobs from the list on the left.' : 'The week at a glance, colored by technician. Tap a job to open it.'}</Help>
      {err && <p className="err" role="alert">{err}</p>}

      {view === 'day' ? (
        <div className="dispatch">
          {mgr && (
            <aside className="card waiting">
              <h2>Needs a time ({unscheduled.length})</h2>
              {unscheduled.map((j) => {
                const a = assign[j.id] ?? { tech: j.tech_id ?? '', at: toLocal(j.scheduled_start) || `${dayKey(day)}T09:00` };
                return (
                  <div key={j.id} className="wait-item">
                    <a href={`#/job/${j.id}`}><strong>{j.title}</strong><small>{customerName(customers[j.customer_id])}</small></a>
                    <input type="datetime-local" aria-label="Arrival" value={a.at} onChange={(e) => setAssign({ ...assign, [j.id]: { ...a, at: e.target.value } })} />
                    <select aria-label="Technician" value={a.tech} onChange={(e) => setAssign({ ...assign, [j.id]: { ...a, tech: e.target.value } })}>
                      <option value="">Unassigned</option>{techs.map((s) => <option key={s.id} value={s.id}>{s.full_name}</option>)}
                    </select>
                    <button className="small" onClick={() => scheduleJob(j)}>Schedule</button>
                  </div>
                );
              })}
              {!unscheduled.length && <p className="empty">Nothing waiting.</p>}
            </aside>
          )}
          <div className="lanes">
            <h2 className="lanes-date">{day.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</h2>
            <div className="lane-grid" style={{ gridTemplateColumns: `repeat(${techs.length + 1}, minmax(200px, 1fr))` }}>
              {[...techs.map((t) => ({ id: t.id, name: t.full_name, color: t.color })), { id: '', name: 'Unassigned', color: '#8a97a8' }].map((lane) => {
                const lj = onDay(dayKey(day)).filter((j) => (j.tech_id ?? '') === lane.id);
                return (
                  <div key={lane.id || 'none'} className="lane">
                    <h3 style={{ borderColor: lane.color }}>{lane.name} <small>{lj.length} job{lj.length === 1 ? '' : 's'}</small></h3>
                    {lj.map((j) => card(j, true))}
                    {!lj.length && <p className="empty">—</p>}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <div className="week">
          {days.map((d) => {
            const k = dayKey(d);
            const dj = onDay(k);
            return (
              <div key={k} className={`day ${k === today ? 'today' : ''}`}>
                <h2><button className="link" onClick={() => { setDay(d); setView('day'); }}>{d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}</button></h2>
                {dj.map((j) => card(j, false))}
                {!dj.length && <p className="empty">—</p>}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
