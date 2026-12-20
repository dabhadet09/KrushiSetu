import { useEffect, useState } from 'react';
import AccountPanel, { type Profile } from './AccountPanel';
import ProductCatalog from './ProductCatalog';
import OfferBoard from './OfferBoard';
import { useLanguage } from './i18n';

type Health = 'checking' | 'online' | 'offline';

export default function App() {
  const { language, setLanguage, t } = useLanguage();
  const [health, setHealth] = useState<Health>('checking');
  const [profile, setProfile] = useState<Profile | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    fetch('/actuator/health', { signal: controller.signal })
      .then(async response => {
        if (!response.ok || (await response.json()).status !== 'UP') throw new Error('Service unavailable');
        setHealth('online');
      })
      .catch(() => { if (!controller.signal.aborted) setHealth('offline'); });
    return () => controller.abort();
  }, []);

  return <div className="page">
    <header className="header"><a className="brand" href="#top"><span className="brand-mark" aria-hidden="true">✳</span><span>KrushiSetu<small lang="mr">कृषीसेतु</small></span></a><nav className="header-nav" aria-label={t('Main navigation')}><a className="header-link" href="#offers">{t('Offers')}</a><a className="header-link" href="#account">{t('Your account ↗')}</a><label className="language-switch"><span className="sr-only">Language / भाषा</span><select aria-label="Language / भाषा" value={language} onChange={e => setLanguage(e.target.value as 'en' | 'mr')}><option value="en">English</option><option value="mr">मराठी</option></select></label></nav></header>
    <main id="top">
      <section className="hero"><div className="hero-copy"><p className="eyebrow"><span /> {t('A PROVISIONAL PRODUCT CONCEPT')}</p><h1>{t('Closer to the farm.')}<br/><em>{t('Better for all.')}</em></h1><p className="intro">{t('A new way to bring communities and farmers together around the harvest. Built thoughtfully, from the ground up.')}</p><a className="primary" href="#how-it-works">{t('Explore the idea')} <span aria-hidden="true">↗</span></a><p className="hero-note">{t('ROOTED IN MAHARASHTRA')} <span>·</span> {t('GROWING WITH COMMUNITY')}</p></div><div className="hero-art" aria-hidden="true"><div className="sun"/><div className="hill hill-back"/><div className="hill hill-middle"/><div className="hill hill-front"/><div className="art-label"><span>{t('FROM SOIL TO COMMUNITY')}</span><strong>{t('Good food begins')}<br/>{t('with connection.')}</strong></div></div></section>
      <section className="story" id="how-it-works"><div><p className="eyebrow">{t('THE IDEA BEHIND KRUSHISETU')}</p><h2>{t('More certainty for growers.')}<br/><em>{t('More connection for communities.')}</em></h2></div><p>{t('We’re exploring a demand-led marketplace where communities reserve seasonal produce ahead of harvest, and local coordinators help bring orders together. The model is a hypothesis we plan to test with farmers and consumers.')}</p></section>
      <section className="steps" aria-label={t('Proposed process')}><article><span>{t('01 / GROW')}</span><h3>{t('Share the harvest')}</h3><p>{t('Farmers share what they expect to have available and when.')}</p></article><article><span>{t('02 / CONNECT')}</span><h3>{t('Bring demand together')}</h3><p>{t('Communities reserve produce during a shared order window.')}</p></article><article><span>{t('03 / COLLECT')}</span><h3>{t('Meet at pickup')}</h3><p>{t('Coordinators help organize collection and community pickup.')}</p></article></section>
      <ProductCatalog />
      <OfferBoard profile={profile} />
      <AccountPanel onProfileChange={setProfile} />
      <section className="notice"><div><p className="eyebrow">{t('BUILT WITH CARE')}</p><h2>{t('Early roots, honest beginnings.')}</h2><p>{t('KrushiSetu is in development. Reservations and pickup records are for testing only; no money is collected or transferred.')}</p></div><div className="status" role="status"><span className={`dot ${health}`} />{t(health === 'checking' ? 'Checking service…' : health === 'online' ? 'Development service online' : 'Development service unavailable')}</div></section>
    </main><footer><span>✳ &nbsp; KrushiSetu <span lang="mr">कृषीसेतु</span></span><span>{t('Growing connections, thoughtfully.')}</span></footer>
  </div>;
}
