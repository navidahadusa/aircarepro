import { Help } from '../components/Help';
import { useEffect, useState } from 'react';
import { list, save, type Role, type Staff } from '../lib/db';
import { useMe } from '../App';

const ROLES: Record<Role, string> = { admin: 'Admin (everything)', office: 'Office (jobs, customers, pipeline)', tech: 'Technician (own jobs, GPS)' };

export default function Team() {
  const me = useMe();
  const [staff, setStaff] = useState<Staff[]>([]);
  const [err, setErr] = useState('');
  const load = () => list<Staff>('staff', { order: 'full_name', ascending: true }).then(setStaff).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, []);

  async function update(s: Staff, patch: Partial<Staff>) {
    if (s.id === me?.id && (patch.role && patch.role !== 'admin' || patch.active === false)) { setErr("You can't remove your own admin access."); return; }
    try { await save('staff', { id: s.id, ...patch }); load(); } catch (x) { setErr((x as Error).message); }
  }

  return (
    <section>
      <div className="bar"><h1>Team</h1></div>
      <Help>Who can log in and what they can do. Turn on Access for new people and choose their role.</Help>
      {err && <p className="err" role="alert">{err}</p>}
      <div className="card">
        <h2>Add a person</h2>
        <ol className="steps">
          <li>In Supabase: <b>Authentication → Users → Add user → Send invitation</b> (or Create new user with a password).</li>
          <li>They appear below as <b>Waiting</b>. Pick their role and turn on <b>Access</b>.</li>
          <li>Technicians: tell them in writing that the work app shares their location while it's open.</li>
        </ol>
      </div>
      <table className="table">
        <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Role</th><th>Color</th><th>Access</th></tr></thead>
        <tbody>
          {staff.map((s) => (
            <tr key={s.id}>
              <td><input aria-label="Name" defaultValue={s.full_name} onBlur={(e) => e.target.value !== s.full_name && update(s, { full_name: e.target.value })} /></td>
              <td>{s.email}</td>
              <td><input aria-label="Phone" type="tel" defaultValue={s.phone} onBlur={(e) => e.target.value !== s.phone && update(s, { phone: e.target.value })} /></td>
              <td><select aria-label="Role" value={s.role} onChange={(e) => update(s, { role: e.target.value as Role })}>{Object.entries(ROLES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></td>
              <td><input aria-label="Calendar color" type="color" value={s.color} onChange={(e) => update(s, { color: e.target.value })} /></td>
              <td><label className="check"><input type="checkbox" checked={s.active} onChange={(e) => update(s, { active: e.target.checked })} /> {s.active ? 'On' : 'Waiting'}</label></td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
