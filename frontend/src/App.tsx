import { useEffect, useState } from 'react';
import AccountPanel, { type Profile } from './AccountPanel';
import ProductCatalog from './ProductCatalog';
import OfferBoard from './OfferBoard';

type Health = 'checking' | 'online' | 'offline';

export default function App() {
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
    <header className="header"><a className="brand" href="#top"><span className="brand-mark" aria-hidden="true">✳</span><span>KrushiSetu<small lang="mr">कृषीसेतु</small></span></a><nav className="header-nav" aria-label="Main navigation"><a className="header-link" href="#offers">Offers</a><a className="header-link" href="#account">Your account ↗</a></nav></header>
    <main id="top">
      <section className="hero"><div className="hero-copy"><p className="eyebrow"><span /> A PROVISIONAL PRODUCT CONCEPT</p><h1>Closer to the farm.<br/><em>Better for all.</em></h1><p className="intro">A new way to bring communities and farmers together around the harvest. Built thoughtfully, from the ground up.</p><a className="primary" href="#how-it-works">Explore the idea <span aria-hidden="true">↗</span></a><p className="hero-note">ROOTED IN MAHARASHTRA <span>·</span> GROWING WITH COMMUNITY</p></div><div className="hero-art" aria-hidden="true"><div className="sun"/><div className="hill hill-back"/><div className="hill hill-middle"/><div className="hill hill-front"/><div className="art-label"><span>FROM SOIL TO COMMUNITY</span><strong>Good food begins<br/>with connection.</strong></div></div></section>
      <section className="story" id="how-it-works"><div><p className="eyebrow">THE IDEA BEHIND KRUSHISETU</p><h2>More certainty for growers.<br/><em>More connection for communities.</em></h2></div><p>We’re exploring a demand-led marketplace where communities reserve seasonal produce ahead of harvest, and local coordinators help bring orders together. The model is a hypothesis we plan to test with farmers and consumers.</p></section>
      <section className="steps" aria-label="Proposed process"><article><span>01 / GROW</span><h3>Share the harvest</h3><p>Farmers share what they expect to have available and when.</p></article><article><span>02 / CONNECT</span><h3>Bring demand together</h3><p>Communities reserve produce during a shared order window.</p></article><article><span>03 / COLLECT</span><h3>Meet at pickup</h3><p>Coordinators help organize collection and community pickup.</p></article></section>
      <ProductCatalog />
      <OfferBoard profile={profile} />
      <AccountPanel onProfileChange={setProfile} />
      <section className="notice"><div><p className="eyebrow">BUILT WITH CARE</p><h2>Early roots, honest beginnings.</h2><p>KrushiSetu is in development. Reservations are for testing only; payment and pickup operations are not yet available.</p></div><div className="status" role="status"><span className={`dot ${health}`} />{health === 'checking' ? 'Checking service…' : health === 'online' ? 'Development service online' : 'Development service unavailable'}</div></section>
    </main><footer><span>✳ &nbsp; KrushiSetu <span lang="mr">कृषीसेतु</span></span><span>Growing connections, thoughtfully.</span></footer>
  </div>;
}
