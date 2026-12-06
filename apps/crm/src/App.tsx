import { useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { DEMO, supabase } from './lib/db';
import Login, { SetPassword } from './pages/Login';
import Leads from './pages/Leads';
import Customers from './pages/Customers';
import Schedule from './pages/Schedule';
import JobDetail from './pages/JobDetail';
import CustomerDetail from './pages/CustomerDetail';

export type Route =
  | { page: 'schedule' } | { page: 'leads' } | { page: 'customers' }
  | { page: 'customer'; id: string } | { page: 'job'; id: string };

function parse(hash: string): Route {
  const [p, id] = hash.replace(/^#\/?/, '').split('/');
  if (p === 'customer' && id) return { page: 'customer', id };
  if (p === 'job' && id) return { page: 'job', id };
  if (p === 'leads' || p === 'customers') return { page: p };
  return { page: 'schedule' };
}
export const go = (r: Route) => { location.hash = '#/' + r.page + ('id' in r ? '/' + r.id : ''); };

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(DEMO);
  const [route, setRoute] = useState<Route>(parse(location.hash));
  const [recovery, setRecovery] = useState(/type=(recovery|invite)/.test(location.hash));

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

  if (!ready) return null;
  if (!DEMO && !session) return <Login />;
  if (!DEMO && recovery) return <SetPassword done={() => { setRecovery(false); location.hash = '#/schedule'; }} />;

  const tab = route.page === 'job' ? 'schedule' : route.page === 'customer' ? 'customers' : route.page;
  return (
    <div className="shell">
      <header className="top">
        <a className="brand" href="#/schedule"><img src={`${import.meta.env.BASE_URL}logo.png`} alt="" width="32" height="32" /> <span>Aircare <b>CRM</b></span></a>
        <nav aria-label="Main">
          <a href="#/schedule" aria-current={tab === 'schedule' ? 'page' : undefined}>Schedule</a>
          <a href="#/leads" aria-current={tab === 'leads' ? 'page' : undefined}>Leads</a>
          <a href="#/customers" aria-current={tab === 'customers' ? 'page' : undefined}>Customers</a>
        </nav>
        {supabase && <button className="ghost" onClick={() => supabase!.auth.signOut()}>Sign out</button>}
      </header>
      {DEMO && <p className="demo">Demo mode: data is saved only in this browser. Connect Supabase to share it with the team.</p>}
      <main>
        {route.page === 'schedule' && <Schedule />}
        {route.page === 'leads' && <Leads />}
        {route.page === 'customers' && <Customers />}
        {route.page === 'customer' && <CustomerDetail id={route.id} />}
        {route.page === 'job' && <JobDetail id={route.id} />}
      </main>
    </div>
  );
}
