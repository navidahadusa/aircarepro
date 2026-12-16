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
import Invoices from './pages/Invoices';
import InvoiceDetail from './pages/InvoiceDetail';
import PublicInvoicePage from './pages/PublicInvoice';
import FollowUps from './pages/FollowUps';
import Reports from './pages/Reports';
import Plans from './pages/Plans';
import Portal from './pages/Portal';
import ImportPage from './pages/ImportPage';
import NotificationBell from './components/NotificationBell';

export type Route =
  | { page: 'today' } | { page: 'schedule' } | { page: 'leads' } | { page: 'customers' } | { page: 'new-job' } | { page: 'price-book' }
  | { page: 'team' } | { page: 'map' } | { page: 'estimates' } | { page: 'settings' } | { page: 'more' }
  | { page: 'invoices' } | { page: 'followups' } | { page: 'reports' } | { page: 'plans' } | { page: 'import' }
  | { page: 'customer'; id: string } | { page: 'job'; id: string } | { page: 'estimate'; id: string } | { page: 'invoice'; id: string };

function parse(hash: string): Route {
  const [p, id] = hash.replace(/^#\/?/, '').split(/[/?]/);
  if (p === 'customer' && id) return { page: 'customer', id };
  if (p === 'job' && id) return { page: 'job', id };
  if (p === 'estimate' && id) return { page: 'estimate', id };
  if (p === 'invoice' && id) return { page: 'invoice', id };
  if (['schedule', 'leads', 'customers', 'new-job', 'price-book', 'team', 'map', 'estimates', 'settings', 'more', 'invoices', 'followups', 'reports', 'plans', 'import'].includes(p)) return { page: p } as Route;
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
  const invoiceToken = location.hash.match(/^#\/i\/([0-9a-z-]{8,})/i)?.[1];
  if (invoiceToken) return <PublicInvoicePage token={invoiceToken} />;
  const portalToken = location.hash.match(/^#\/c\/([0-9a-z-]{8,})/i)?.[1];
  if (portalToken) return <Portal token={portalToken} />;
  if (/^#\/book/.test(location.hash)) return <Book />;
  if (!ready) return <Splash />;
  if (!DEMO && !session) return <Login />;
  if (!DEMO && recovery) return <SetPassword done={() => { setRecovery(false); location.hash = '#/today'; }} />;
  if (!meLoaded) return <Splash />;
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
  const tab = route.page === 'job' ? 'today' : route.page === 'customer' ? 'customers' : route.page === 'estimate' ? 'estimates' : route.page === 'invoice' ? 'invoices' : route.page;
  const link = (page: string, label: string) => <a href={`#/${page}`} aria-current={tab === page ? 'page' : undefined}>{label}</a>;

  return (
    <MeContext.Provider value={me}>
      <div className="shell">
        <header className="top">
          <a className="brand" href="#/today"><img src={`${import.meta.env.BASE_URL}logo.png`} alt="" width="32" height="32" /> <span>Aircare <b>CRM</b></span></a>
          <nav aria-label="Main">
            {link('today', 'Today')}
            {link('schedule', 'Schedule')}
            {mgr && link('followups', 'Follow-ups')}
            {mgr && link('leads', 'Pipeline')}
            {link('customers', mgr ? 'Customers' : 'My customers')}
            {link('estimates', 'Estimates')}
            {mgr && link('invoices', 'Invoices')}
            {mgr && link('reports', 'Reports')}
            {link('price-book', 'Price book')}
            {mgr && link('plans', 'Comfort Club')}
            {admin && link('map', 'Map')}
            {admin && link('team', 'Team')}
            {admin && link('settings', 'Settings')}
          </nav>
          <NotificationBell tech={!mgr} />
          <a className="btn new" href="#/new-job">+ New job</a>
          <span className={`gps ${gps.on ? 'on' : ''}`} title={gps.status}>{gps.on ? '● GPS' : ''}</span>
          {supabase && <button className="ghost" onClick={() => supabase!.auth.signOut()}>Sign out</button>}
        </header>
        {DEMO && <p className="demo">Demo mode: data is saved only in this browser.</p>}
        <main>
          {route.page === 'today' && <Today />}
          {route.page === 'schedule' && <Schedule />}
          {route.page === 'estimates' && <Estimates />}
          {route.page === 'estimate' && <EstimateDetail id={route.id} />}
          {route.page === 'invoices' && mgr && <Invoices />}
          {route.page === 'invoice' && <InvoiceDetail id={route.id} />}
          {route.page === 'followups' && mgr && <FollowUps />}
          {route.page === 'reports' && mgr && <Reports />}
          {route.page === 'plans' && mgr && <Plans />}
          {route.page === 'import' && admin && <ImportPage />}
          {route.page === 'settings' && admin && <SettingsPage />}
          {route.page === 'more' && (
            <section>
              <div className="bar"><h1>More</h1></div>
              <ul className="list">
                {mgr && <li><a href="#/followups"><strong>Follow-ups</strong><span>Who to call, text or email today, with the message ready</span></a></li>}
                <li><a href="#/customers"><strong>{mgr ? 'Customers' : 'My customers'}</strong><span>{mgr ? 'Contacts, tags, timeline, plans and portal links' : 'Customers you added and customers on your jobs'}</span></a></li>
                {mgr && <li><a href="#/leads"><strong>Pipeline</strong><span>Leads that aren’t jobs yet</span></a></li>}
                {mgr && <li><a href="#/invoices"><strong>Invoices</strong><span>Open, overdue and paid</span></a></li>}
                {mgr && <li><a href="#/reports"><strong>Reports</strong><span>Revenue, close rate, leads by source, cost per lead</span></a></li>}
                {mgr && <li><a href="#/plans"><strong>Comfort Club</strong><span>Maintenance plan members and visits due</span></a></li>}
                <li><a href="#/estimates"><strong>Estimates</strong><span>Quotes waiting for approval</span></a></li>
                <li><a href="#/price-book"><strong>Price book</strong><span>Services, parts and prices</span></a></li>
                {admin && <li><a href="#/map"><strong>Technician map</strong><span>Where the team is</span></a></li>}
                {admin && <li><a href="#/team"><strong>Team</strong><span>Logins, roles and access</span></a></li>}
                {admin && <li><a href="#/import"><strong>Import from Housecall Pro</strong><span>Bring customers and job history over from a CSV export</span></a></li>}
                {admin && <li><a href="#/settings"><strong>Settings</strong><span>Terms, messages, company info, booking links</span></a></li>}
                {supabase && <li><button className="ghost" onClick={() => supabase!.auth.signOut()}>Sign out</button></li>}
              </ul>
              <p className="hint">Install on iPhone: open this page in Safari, tap Share, then “Add to Home Screen”.</p>
            </section>
          )}
          {route.page === 'leads' && mgr && <Leads />}
          {route.page === 'customers' && <Customers />}
          {route.page === 'customer' && <CustomerDetail id={route.id} />}
          {route.page === 'job' && <JobDetail id={route.id} gps={gps} />}
          {route.page === 'new-job' && <NewJob />}
          {route.page === 'price-book' && <PriceBook />}
          {route.page === 'team' && admin && <Team />}
          {route.page === 'map' && admin && <MapPage />}
        </main>
        <nav className="tabbar" aria-label="Quick">
          <a href="#/today" aria-current={tab === 'today' ? 'page' : undefined}>Today</a>
          <a href="#/schedule" aria-current={tab === 'schedule' ? 'page' : undefined}>Schedule</a>
          <a href="#/new-job" className="plus" aria-label="New job">+</a>
          {mgr ? <a href="#/followups" aria-current={tab === 'followups' ? 'page' : undefined}>Follow-ups</a> : <a href="#/customers" aria-current={tab === 'customers' ? 'page' : undefined}>Customers</a>}
          <a href="#/more" aria-current={tab === 'more' ? 'page' : undefined}>More</a>
        </nav>
      </div>
    </MeContext.Provider>
  );
}

/** Same logo screen as index.html, shown while the session and staff record load. */
function Splash() {
  return (
    <div className="splash" role="status" aria-label="Loading">
      <img src={`${import.meta.env.BASE_URL}logo.png`} alt="Chicago Aircare Pro" />
      <div className="splash-name">CHICAGO AIRCARE <b>PRO</b></div>
      <div className="splash-bar" />
    </div>
  );
}
