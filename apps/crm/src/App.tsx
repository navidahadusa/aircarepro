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
import Today from './pages/Today';
import Estimates from './pages/Estimates';
import EstimateDetail from './pages/EstimateDetail';
import SettingsPage from './pages/SettingsPage';
import PublicEstimatePage from './pages/PublicEstimate';
import Book from './pages/Book';

export type Route =
  | { page: 'today' } | { page: 'schedule' } | { page: 'leads' } | { page: 'customers' } | { page: 'new-job' } | { page: 'price-book' }
  | { page: 'team' } | { page: 'map' } | { page: 'estimates' } | { page: 'settings' } | { page: 'more' }
  | { page: 'customer'; id: string } | { page: 'job'; id: string } | { page: 'estimate'; id: string };

function parse(hash: string): Route {
  const [p, id] = hash.replace(/^#\/?/, '').split(/[/?]/);
  if (p === 'customer' && id) return { page: 'customer', id };
  if (p === 'job' && id) return { page: 'job', id };
  if (p === 'estimate' && id) return { page: 'estimate', id };
  if (['schedule', 'leads', 'customers', 'new-job', 'price-book', 'team', 'map', 'estimates', 'settings', 'more'].includes(p)) return { page: p } as Route;
  return { page: 'today' };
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

  const publicToken = location.hash.match(/^#\/p\/([0-9a-f-]{36})/i)?.[1];
  if (publicToken) return <PublicEstimatePage token={publicToken} />;
  if (/^#\/book/.test(location.hash)) return <Book />;
  if (!ready) return null;
  if (!DEMO && !session) return <Login />;
  if (!DEMO && recovery) return <SetPassword done={() => { setRecovery(false); location.hash = '#/today'; }} />;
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
  const tab = route.page === 'job' ? 'today' : route.page === 'customer' ? 'customers' : route.page === 'estimate' ? 'estimates' : route.page;
  const link = (page: string, label: string) => <a href={`#/${page}`} aria-current={tab === page ? 'page' : undefined}>{label}</a>;

  return (
    <MeContext.Provider value={me}>
      <div className="shell">
        <header className="top">
          <a className="brand" href="#/today"><img src={`${import.meta.env.BASE_URL}logo.png`} alt="" width="32" height="32" /> <span>Aircare <b>CRM</b></span></a>
          <nav aria-label="Main">
            {link('today', 'Today')}
            {link('schedule', 'Schedule')}
            {mgr && link('leads', 'Pipeline')}
            {mgr && link('customers', 'Customers')}
            {link('estimates', 'Estimates')}
            {link('price-book', 'Price book')}
            {admin && link('map', 'Map')}
            {admin && link('team', 'Team')}
            {admin && link('settings', 'Settings')}
          </nav>
          {mgr && <a className="btn new" href="#/new-job">+ New job</a>}
          <span className={`gps ${gps.on ? 'on' : ''}`} title={gps.status}>{gps.on ? '● GPS' : ''}</span>
          {supabase && <button className="ghost" onClick={() => supabase!.auth.signOut()}>Sign out</button>}
        </header>
        {DEMO && <p className="demo">Demo mode: data is saved only in this browser.</p>}
        <main>
          {route.page === 'today' && <Today />}
          {route.page === 'schedule' && <Schedule />}
          {route.page === 'estimates' && <Estimates />}
          {route.page === 'estimate' && <EstimateDetail id={route.id} />}
          {route.page === 'settings' && admin && <SettingsPage />}
          {route.page === 'more' && (
            <section>
              <div className="bar"><h1>More</h1></div>
              <ul className="list">
                {mgr && <li><a href="#/leads"><strong>Pipeline</strong><span>Leads that aren’t jobs yet</span></a></li>}
                <li><a href="#/estimates"><strong>Estimates</strong><span>Quotes waiting for approval</span></a></li>
                <li><a href="#/price-book"><strong>Price book</strong><span>Services, parts and prices</span></a></li>
                {admin && <li><a href="#/map"><strong>Technician map</strong><span>Where the team is</span></a></li>}
                {admin && <li><a href="#/team"><strong>Team</strong><span>Logins, roles and access</span></a></li>}
                {admin && <li><a href="#/settings"><strong>Settings</strong><span>Terms, messages, company info, booking links</span></a></li>}
                {supabase && <li><button className="ghost" onClick={() => supabase!.auth.signOut()}>Sign out</button></li>}
              </ul>
              <p className="hint">Install on iPhone: open this page in Safari, tap Share, then “Add to Home Screen”.</p>
            </section>
          )}
          {route.page === 'leads' && mgr && <Leads />}
          {route.page === 'customers' && mgr && <Customers />}
          {route.page === 'customer' && mgr && <CustomerDetail id={route.id} />}
          {route.page === 'job' && <JobDetail id={route.id} gps={gps} />}
          {route.page === 'new-job' && mgr && <NewJob />}
          {route.page === 'price-book' && <PriceBook />}
          {route.page === 'team' && admin && <Team />}
          {route.page === 'map' && admin && <MapPage />}
        </main>
        <nav className="tabbar" aria-label="Quick">
          <a href="#/today" aria-current={tab === 'today' ? 'page' : undefined}>Today</a>
          <a href="#/schedule" aria-current={tab === 'schedule' ? 'page' : undefined}>Schedule</a>
          {mgr ? <a href="#/new-job" className="plus" aria-label="New job">+</a> : <a href="#/estimates" aria-current={tab === 'estimates' ? 'page' : undefined}>Estimates</a>}
          {mgr ? <a href="#/customers" aria-current={tab === 'customers' ? 'page' : undefined}>Customers</a> : <a href="#/price-book" aria-current={tab === 'price-book' ? 'page' : undefined}>Prices</a>}
          <a href="#/more" aria-current={tab === 'more' ? 'page' : undefined}>More</a>
        </nav>
      </div>
    </MeContext.Provider>
  );
}
