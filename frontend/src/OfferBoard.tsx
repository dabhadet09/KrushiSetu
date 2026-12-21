import { useEffect, useRef, useState } from 'react';
import type { Profile } from './AccountPanel';
import ReservationForm from './ReservationForm';
import { indiaTime } from './format';
import { useLanguage } from './i18n';
type Offer = { id: string; productName: string; farmerName: string; quantity: string; availableQuantity: string; unit: string; pricePerUnit: string; harvestDate: string; grade: string; community: string; pickupLocation: string; orderDeadline: string; pickupStart: string; pickupEnd: string };
export default function OfferBoard({ profile = null }: { profile?: Profile | null }) {
  const { t, language } = useLanguage();
  const [items, setItems] = useState<Offer[]>([]); const [page, setPage] = useState(0); const [last, setLast] = useState(true);
  const [loading, setLoading] = useState(true); const [error, setError] = useState(false);
  const [revision, setRevision] = useState(0);
  const loadedPage = useRef<number | null>(null);
  useEffect(() => {
    const refresh = () => { setPage(0); setRevision(value => value + 1); };
    window.addEventListener('krushisetu:offers-changed', refresh);
    return () => window.removeEventListener('krushisetu:offers-changed', refresh);
  }, []);
  useEffect(() => {
    const controller = new AbortController(); if (loadedPage.current !== page) setLoading(true); setError(false);
    fetch(`/api/v1/offers?page=${page}`, { signal: controller.signal }).then(async r => { if (!r.ok) throw new Error(); const data = await r.json(); if (!Array.isArray(data.content)) throw new Error(); setItems(data.content); setLast(data.last); loadedPage.current = page; })
      .catch(() => { if (!controller.signal.aborted) setError(true); }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [page, revision]);
  return <section className="catalog-section" id="offers"><p className="eyebrow">{t('COMMUNITY OFFERS')}</p><h2>{t('From growers to your community.')}</h2><p>{t('Development preview: reservations and pickup records are for testing only. No money is collected or transferred.')}</p>
    {loading ? <p>{t('Loading offers…')}</p> : error ? <p role="alert">{t('Offers are unavailable. Please try again later.')}</p> : !items.length ? <p>{t('No community offers are open right now.')}</p> : <ul className="offer-list">{items.map(o => <li key={o.id}><h3>{t(o.productName)}</h3><p>{o.availableQuantity ?? o.quantity} {t(o.unit === 'KG' ? 'kg' : 'pieces')} {t('available')} · ₹{o.pricePerUnit} {t('per')} {t(o.unit === 'KG' ? 'kg' : 'piece')}</p><p>{t('Farmer')}: {o.farmerName} · {t('Harvest')}: {o.harvestDate} · {t('Farmer-reported grade')}: {o.grade === 'UNSPECIFIED' ? t('not specified') : o.grade}</p><p>{o.community} · {o.pickupLocation}</p><p>{t('Deadline')}: {indiaTime(o.orderDeadline, language)}<br />{t('Pickup')}: {indiaTime(o.pickupStart, language)} – {indiaTime(o.pickupEnd, language)}</p>
      {profile?.role === 'CONSUMER' ? <ReservationForm key={`${profile.id}-${o.id}`} offerId={o.id} consumerId={profile.id} available={o.availableQuantity ?? o.quantity} unit={o.unit} price={o.pricePerUnit} /> : <p>{t('Sign in as a consumer to reserve.')}</p>}
    </li>)}</ul>}
    {!loading && !error && <div className="harvest-pages"><button type="button" disabled={page === 0} onClick={() => setPage(page - 1)}>{t('Previous')}</button><span>{t('Page')} {page + 1}</span><button type="button" disabled={last} onClick={() => setPage(page + 1)}>{t('Next')}</button></div>}
  </section>;
}
