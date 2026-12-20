import { useEffect, useState } from 'react';
import type { Profile } from './AccountPanel';
import ReservationForm from './ReservationForm';
import { indiaTime } from './format';
type Offer = { id: string; productName: string; farmerName: string; quantity: string; availableQuantity: string; unit: string; pricePerUnit: string; harvestDate: string; grade: string; community: string; pickupLocation: string; orderDeadline: string; pickupStart: string; pickupEnd: string };
export default function OfferBoard({ profile = null }: { profile?: Profile | null }) {
  const [items, setItems] = useState<Offer[]>([]); const [page, setPage] = useState(0); const [last, setLast] = useState(true);
  const [loading, setLoading] = useState(true); const [error, setError] = useState(false);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    const refresh = () => { setPage(0); setRevision(value => value + 1); };
    window.addEventListener('krushisetu:offers-changed', refresh);
    return () => window.removeEventListener('krushisetu:offers-changed', refresh);
  }, []);
  useEffect(() => {
    const controller = new AbortController(); setLoading(true); setError(false);
    fetch(`/api/v1/offers?page=${page}`, { signal: controller.signal }).then(async r => { if (!r.ok) throw new Error(); const data = await r.json(); if (!Array.isArray(data.content)) throw new Error(); setItems(data.content); setLast(data.last); })
      .catch(() => { if (!controller.signal.aborted) setError(true); }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [page, revision]);
  return <section className="catalog-section" id="offers"><p className="eyebrow">COMMUNITY OFFERS</p><h2>From growers to your community.</h2><p>Development preview: reservations are for testing only. No payment is taken and pickup operations are not yet available.</p>
    {loading ? <p>Loading offers…</p> : error ? <p role="alert">Offers are unavailable. Please try again later.</p> : !items.length ? <p>No community offers are open right now.</p> : <ul className="offer-list">{items.map(o => <li key={o.id}><h3>{o.productName}</h3><p>{o.availableQuantity ?? o.quantity} {o.unit === 'KG' ? 'kg' : 'pieces'} available · ₹{o.pricePerUnit} per {o.unit === 'KG' ? 'kg' : 'piece'}</p><p>Farmer: {o.farmerName} · Harvest: {o.harvestDate} · Farmer-reported grade: {o.grade === 'UNSPECIFIED' ? 'not specified' : o.grade}</p><p>{o.community} · {o.pickupLocation}</p><p>Deadline: {indiaTime(o.orderDeadline)}<br />Pickup: {indiaTime(o.pickupStart)} – {indiaTime(o.pickupEnd)}</p>
      {profile?.role === 'CONSUMER' ? <ReservationForm key={`${profile.id}-${o.id}`} offerId={o.id} consumerId={profile.id} available={o.availableQuantity ?? o.quantity} unit={o.unit} price={o.pricePerUnit} /> : <p>Sign in as a consumer to reserve.</p>}
    </li>)}</ul>}
    {!loading && !error && <div className="harvest-pages"><button type="button" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</button><span>Page {page + 1}</span><button type="button" disabled={last} onClick={() => setPage(page + 1)}>Next</button></div>}
  </section>;
}
