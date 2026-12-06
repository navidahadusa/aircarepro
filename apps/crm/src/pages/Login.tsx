import { useState } from 'react';
import { supabase } from '../lib/db';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setMsg('');
    const { error } = await supabase!.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) setMsg(error.message);
  }

  async function reset() {
    if (!email) { setMsg('Enter your email first.'); return; }
    const { error } = await supabase!.auth.resetPasswordForEmail(email, { redirectTo: location.origin + import.meta.env.BASE_URL });
    setMsg(error ? error.message : 'Check your email for a reset link.');
  }

  return (
    <div className="login">
      <form className="card" onSubmit={submit}>
        <img src={`${import.meta.env.BASE_URL}logo.png`} alt="Chicago Aircare Pro" width="72" height="72" />
        <h1>Aircare CRM</h1>
        <label>Email<input type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <label>Password<input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} /></label>
        <button disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
        <button type="button" className="link" onClick={reset}>Forgot password?</button>
        {msg && <p role="alert" className="err">{msg}</p>}
      </form>
    </div>
  );
}

export function SetPassword({ done }: { done: () => void }) {
  const [password, setPassword] = useState('');
  const [msg, setMsg] = useState('');
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 10) { setMsg('Use at least 10 characters.'); return; }
    const { error } = await supabase!.auth.updateUser({ password });
    if (error) setMsg(error.message); else done();
  }
  return (
    <div className="login">
      <form className="card" onSubmit={submit}>
        <h1>Set your password</h1>
        <label>New password<input type="password" autoComplete="new-password" required value={password} onChange={(e) => setPassword(e.target.value)} /></label>
        <button>Save password</button>
        {msg && <p role="alert" className="err">{msg}</p>}
      </form>
    </div>
  );
}
