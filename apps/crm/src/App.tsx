import { createContext, useContext, useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { DEMO, me as loadMe, supabase, type Staff } from './lib/db';
import { useLocationSharing } from './lib/gps';
import Login, { SetPassword } from './pages/Login';
import Leads from './pages/Leads';
import Customers from './pages/Customers';
import Schedule from './pages/Schedule';
import JobDetail from './pages/JobDetail';
import CustomerDetail from './pages/CustomerDetail';
import NewJob from './pages/NewJob';
import PriceBook from './pages/PriceBook';
import Team from './pages/Team';
import MapPage from './pages/MapPage';

export type Route =
  | { page: 'schedule' } | { page: 'leads' } | { page: 'customers' } | { page: 'new-job' } | { page: 'price-book' }
  | { page: 'team' } | { page: 'map' } | { page: 'customer'; id: string } | { page: 'job'; id: string };

function parse(hash: string): Route {
  const [p, id] = hash.replace(/^#\/?/, '').split(/[/?]/);
  if (p === 'customer' && id) return { page: 'customer', id };
  if (p === 'job' && id) return { page: 'job', id };
  if (['leads', 'customers', 'new-job', 'price-book', 'team', 'map'].includes(p)) return { page: p } as Route;
  return { page: 'schedule' };
}
export const go = (r: Route) => { location.hash = '#/' + r.page + ('id' in r ? '/' + r.id : ''); };

export const MeContext = createContext<Staff | null>(null);
export const useMe = () => useContext(MeContext);
export const isManager = (s: Staff | null) => s?.role === 'admin' || s?.role === 'office';

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(DEMO);
  const [route, setRoute] = useState<Route>(parse(location.hash));
  const [recovery, setRecovery] = useState(/type=(recovery|invite)/.test(location.hash));
  const [me, setMe] = useState<Staff | null>(null);
  const [meLoaded, setMeLoaded] = useState(false);
  const [meErr, setMeErr] = useState('');

  useEffect(() => {
    const on = () => setRoute(parse(location.hash));
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setReady(true); });
    const { data } = supabase.auth.onAuthStateChange((e, s) => { setSession(s); if (e === 'PASSWORD_RECOVERY') setRecovery(true); });
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!DEMO && !session) { setMe(null); setMeLoaded(false); return; }
    loadMe().then((m) => { setMe(m); setMeErr(''); setMeLoaded(true); }).catch((e) => { setMeErr(e?.message ?? String(e)); setMeLoaded(true); });
  }, [session]);

  const gps = useLocationSharing(me);

  if (!ready) return null;
  if (!DEMO && !session) return <Login />;
  if (!DEMO && recovery) return <SetPassword done={() => { setRecovery(false); location.hash = '#/schedule'; }} />;
  if (!meLoaded) return null;
  if (!me || !me.active) {
    return (
      <div className="login"><div className="card">
        <h1>Waiting for access</h1>
        <p>Your login works, but an admin hasn't turned on your access yet. Ask the owner to activate you on the Team page.</p>
        <p className="hint">Signed in as {session?.user.email ?? ''}. {me ? `Staff record: role ${me.role}, access ${me.active ? 'on' : 'off'}.` : 'No staff record found for this login.'}</p>
        {meErr && <p className="err" role="alert">Database error: {meErr}</p>}
        {supabase && <button onClick={() => supabase!.auth.signOut()}>Sign out</button>}
      </div></div>
    );
  }

  const mgr = isManager(me);
  const admin = me.role === 'admin';
  const tab = route.page === 'job' ? 'schedule' : route.page === 'customer' ? 'customers' : route.page;
  const link = (page: string, label: string) => <a href={`#/${page}`} aria-current={tab === page ? 'page' : undefined}>{label}</a>;

  return (
    <MeContext.Provider value={me}>
      <div className="shell">
        <header className="top">
          <a className="brand" href="#/schedule"><img src={`${import.meta.env.BASE_URL}logo.png`} alt="" width="32" height="32" /> <span>Aircare <b>CRM</b></span></a>
          <nav aria-label="Main">
            {link('schedule', 'Schedule')}
            {mgr && link('leads', 'Pipeline')}
            {mgr && link('customers', 'Customers')}
            {link('price-book', 'Price book')}
            {admin && link('map', 'Map')}
            {admin && link('team', 'Team')}
          </nav>
          {mgr && <a className="btn new" href="#/new-job">+ New job</a>}
          <span className={`gps ${gps.on ? 'on' : ''}`} title={gps.status}>{gps.on ? '● GPS' : ''}</span>
          {supabase && <button className="ghost" onClick={() => supabase!.auth.signOut()}>Sign out</button>}
        </header>
        {DEMO && <p className="demo">Demo mode: data is saved only in this browser.</p>}
        <main>
          {route.page === 'schedule' && <Schedule />}
          {route.page === 'leads' && mgr && <Leads />}
          {route.page === 'customers' && mgr && <Customers />}
          {route.page === 'customer' && mgr && <CustomerDetail id={route.id} />}
          {route.page === 'job' && <JobDetail id={route.id} gps={gps} />}
          {route.page === 'new-job' && mgr && <NewJob />}
          {route.page === 'price-book' && <PriceBook />}
          {route.page === 'team' && admin && <Team />}
          {route.page === 'map' && admin && <MapPage />}
        </main>
      </div>
    </MeContext.Provider>
  );
}
