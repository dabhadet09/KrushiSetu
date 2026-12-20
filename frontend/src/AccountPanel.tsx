import { FormEvent, useEffect, useState } from 'react';
import HarvestLots from './HarvestLots';
import CoordinatorOffers from './CoordinatorOffers';
import OrdersPanel from './OrdersPanel';
import DemandPanel from './DemandPanel';
import CoordinatorFulfillment from './CoordinatorFulfillment';
import FarmerSettlements from './FarmerSettlements';
import { mutation } from './api';
import { useLanguage } from './i18n';

export type Profile = { id: string; email: string; role: 'FARMER' | 'CONSUMER' | 'COORDINATOR'; displayName: string; farmName: string | null; locality: string | null };
type Mode = 'login' | 'register';

export default function AccountPanel({ onProfileChange }: { onProfileChange?: (profile: Profile | null) => void }) {
  const { t, language } = useLanguage();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [mode, setMode] = useState<Mode>('login');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<'FARMER' | 'CONSUMER'>('CONSUMER');
  const [farmName, setFarmName] = useState('');
  const [locality, setLocality] = useState('');

  const applyProfile = (value: Profile) => { setProfile(value); onProfileChange?.(value); setName(value.displayName); setFarmName(value.farmName ?? ''); setLocality(value.locality ?? ''); };
  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/v1/me', { signal: controller.signal, credentials: 'same-origin' })
      .then(async response => { if (response.ok) applyProfile(await response.json() as Profile); else if (response.status !== 401) throw new Error(); })
      .catch(() => { if (!controller.signal.aborted) setError('Account service is unavailable. Please start the backend and try again.'); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, []);

  async function submitAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(''); setMessage('');
    try {
      if (mode === 'register') {
        const registered = await mutation('/api/v1/auth/register', 'POST', { email, password, role, displayName: name });
        if (!registered.ok) { setError(registered.status === 409 ? 'An account with that email may already exist.' : 'Could not create your account. Check your details and try again.'); return; }
      }
      const response = await mutation('/api/v1/auth/login', 'POST', { email, password });
      if (!response.ok) { setError(mode === 'register' ? 'Account created. Please sign in with your email and password.' : 'Could not sign in. Check your email and password.'); setMode('login'); return; }
      applyProfile(await response.json() as Profile); setPassword(''); setMessage('Signed in successfully.');
    } catch { setError('Could not connect to the account service. Please try again.'); }
    finally { setBusy(false); }
  }
  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(''); setMessage('');
    try {
      const response = await mutation('/api/v1/me', 'PUT', { displayName: name, farmName: profile?.role === 'FARMER' ? farmName : null, locality });
      if (!response.ok) { setError(response.status === 401 ? 'Your session has expired. Please sign in again.' : 'Could not save your profile. Check your details.'); if (response.status === 401) { setProfile(null); onProfileChange?.(null); } return; }
      applyProfile(await response.json() as Profile); setMessage('Profile saved.');
    } catch { setError('Could not connect to the account service. Please try again.'); }
    finally { setBusy(false); }
  }
  async function logout() {
    setBusy(true); setError(''); setMessage('');
    try { const response = await mutation('/api/v1/auth/logout', 'POST'); if (!response.ok) throw new Error(); setProfile(null); onProfileChange?.(null); setName(''); setFarmName(''); setLocality(''); setMessage('Signed out.'); }
    catch { setError('Could not sign out. Please try again.'); } finally { setBusy(false); }
  }
  return <section className="account-section" id="account" aria-labelledby="account-heading">
    <div className="account-intro"><p className="eyebrow">{t('YOUR KRUSHISETU ACCOUNT')}</p><h2 id="account-heading">{t('A little closer to the harvest.')}</h2><p>{t('Create a farmer or consumer account to start building your profile. The marketplace is still in development.')}</p></div>
    <div className="account-card">
      {loading ? <p>{t('Checking your session…')}</p> : profile ? <><div className="account-title"><div><p className="eyebrow">{t(profile.role === 'FARMER' ? 'Farmer role' : profile.role === 'CONSUMER' ? 'Consumer' : 'Coordinator')} {t('PROFILE')}</p><h3>{t('Welcome,')} {profile.displayName}</h3><p>{profile.email}</p></div><button type="button" className="text-button" disabled={busy} onClick={logout}>{t('Sign out')}</button></div>
        <form onSubmit={saveProfile}><label htmlFor="profile-name">{t('Your name')}</label><input id="profile-name" required maxLength={100} value={name} onChange={e => setName(e.target.value)} />
          {profile.role === 'FARMER' && <><label htmlFor="farm-name">{t('Farm name')} <span>{t('(optional)')}</span></label><input id="farm-name" maxLength={100} value={farmName} onChange={e => setFarmName(e.target.value)} /></>}
          <label htmlFor="locality">{t('Town or village')} <span>{t('(optional)')}</span></label><input id="locality" maxLength={100} value={locality} onChange={e => setLocality(e.target.value)} />
          <button className="form-button" disabled={busy} type="submit">{t(busy ? 'Saving…' : 'Save profile')}</button></form></> : <><div className="account-title"><h3>{t(mode === 'login' ? 'Welcome back' : 'Join KrushiSetu')}</h3><button type="button" className="text-button" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); setMessage(''); }}>{t(mode === 'login' ? 'Create account' : 'Sign in')}</button></div>
        <form onSubmit={submitAccount}>{mode === 'register' && <><label htmlFor="name">{t('Your name')}</label><input id="name" required maxLength={100} autoComplete="name" value={name} onChange={e => setName(e.target.value)} /><label htmlFor="role">{t('I am a')}</label><select id="role" value={role} onChange={e => setRole(e.target.value as 'FARMER' | 'CONSUMER')}><option value="CONSUMER">{t('Consumer')}</option><option value="FARMER">{t('Farmer role')}</option></select></>}
          <label htmlFor="email">{t('Email address')}</label><input id="email" type="email" required maxLength={254} autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} />
          <label htmlFor="password">{t('Password')} {mode === 'register' && <span>{t('(at least 10 characters)')}</span>}</label><input id="password" type="password" required minLength={mode === 'register' ? 10 : undefined} maxLength={72} autoComplete={mode === 'register' ? 'new-password' : 'current-password'} value={password} onChange={e => setPassword(e.target.value)} />
          <button className="form-button" disabled={busy} type="submit">{t(busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account')}</button></form></>}
      {error && <p className="form-error" role="alert">{t(error)}</p>}{message && <p className="form-success" role="status">{t(message)}</p>}
      {profile && language === 'mr' && <p>{t('Workspaces are currently available in English.')}</p>}
      <div lang="en">
      {profile?.role === 'FARMER' && <HarvestLots key={profile.id} mutate={mutation} />}
      {profile?.role === 'FARMER' && <FarmerSettlements key={`settlements-${profile.id}`} />}
      {profile?.role === 'COORDINATOR' && <CoordinatorOffers key={profile.id} mutate={mutation} />}
      {profile?.role === 'COORDINATOR' && <DemandPanel key={`demand-${profile.id}`} />}
      {profile?.role === 'COORDINATOR' && <CoordinatorFulfillment key={`fulfillment-${profile.id}`} accountId={profile.id} />}
      {profile?.role === 'CONSUMER' && <OrdersPanel key={profile.id} />}
      </div>
    </div>
  </section>;
}
