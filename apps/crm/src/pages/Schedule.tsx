import { Help } from '../components/Help';
import { useEffect, useMemo, useState } from 'react';
import { customerName, list, type Customer, type Job, type Staff } from '../lib/db';

const dayKey = (d: Date) => d.toISOString().slice(0, 10);
function startOfWeek(d: Date) { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; }

export default function Schedule() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [customers, setCustomers] = useState<Record<string, Customer>>({});
  const [staff, setStaff] = useState<Record<string, Staff>>({});
  const [week, setWeek] = useState(startOfWeek(new Date()));
  const [err, setErr] = useState('');

  useEffect(() => {
    Promise.all([list<Job>('jobs', { order: 'scheduled_start', ascending: true }), list<Customer>('customers'), list<Staff>('staff')])
      .then(([j, c, s]) => { setJobs(j); setCustomers(Object.fromEntries(c.map((x) => [x.id, x]))); setStaff(Object.fromEntries(s.map((x) => [x.id, x]))); })
      .catch((e) => setErr(e.message));
  }, []);

  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => { const d = new Date(week); d.setDate(d.getDate() + i); return d; }), [week]);
  const unscheduled = jobs.filter((j) => !j.scheduled_start && j.status !== 'canceled' && j.status !== 'completed');
  const shift = (n: number) => { const d = new Date(week); d.setDate(d.getDate() + n * 7); setWeek(d); };
  const today = dayKey(new Date());

  return (
    <section>
      <div className="bar">
        <h1>Schedule</h1>
        <div className="row">
          <button className="ghost" onClick={() => shift(-1)} aria-label="Previous week">←</button>
          <button className="ghost" onClick={() => setWeek(startOfWeek(new Date()))}>This week</button>
          <button className="ghost" onClick={() => shift(1)} aria-label="Next week">→</button>
        </div>
      </div>
      <Help>The week at a glance. Each job is colored by technician. Tap a job to open it; jobs without a time are listed at the top.</Help>
      {err && <p className="err" role="alert">{err}</p>}
      {!!unscheduled.length && (
        <div className="card">
          <h2>Needs a time ({unscheduled.length})</h2>
          <ul className="list compact">{unscheduled.map((j) => (
            <li key={j.id}><a href={`#/job/${j.id}`}><strong>{j.title}</strong><span>{customerName(customers[j.customer_id])}</span></a></li>
          ))}</ul>
        </div>
      )}
      <div className="week">
        {days.map((d) => {
          const k = dayKey(d);
          const dj = jobs.filter((j) => j.scheduled_start && dayKey(new Date(j.scheduled_start)) === k && j.status !== 'canceled');
          return (
            <div key={k} className={`day ${k === today ? 'today' : ''}`}>
              <h2>{d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}</h2>
              {dj.map((j) => {
                const t = j.tech_id ? staff[j.tech_id] : undefined;
                return (
                  <a key={j.id} className={`slot s-${j.status}`} href={`#/job/${j.id}`} style={t ? { borderLeftColor: t.color } : undefined}>
                    <b>{new Date(j.scheduled_start!).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</b>
                    <span>{j.title}</span>
                    <small>{customerName(customers[j.customer_id])}{t ? ` · ${t.full_name}` : ''}</small>
                  </a>
                );
              })}
              {!dj.length && <p className="empty">—</p>}
            </div>
          );
        })}
      </div>
    </section>
  );
}
