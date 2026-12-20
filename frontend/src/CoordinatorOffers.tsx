import { FormEvent, useEffect, useState } from 'react';

type Lot = { id: string; productName: string; farmerName: string; quantity: string; unit: string; pricePerUnit: string };
type Props = { mutate: (path: string, method: string, body?: unknown) => Promise<Response> };

export default function CoordinatorOffers({ mutate }: Props) {
  const [lotId, setLotId] = useState('');
  const [reviewed, setReviewed] = useState<Lot[]>([]);
  const [page, setPage] = useState(0);
  const [last, setLast] = useState(true);
  const [selected, setSelected] = useState('');
  const [quantity, setQuantity] = useState('');
  const [community, setCommunity] = useState('');
  const [pickup, setPickup] = useState('');
  const [deadline, setDeadline] = useState('');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const selectedLot = reviewed.find(lot => lot.id === selected);
  async function load(nextPage: number) {
    const response = await fetch(`/api/v1/coordinator/harvest-lots?page=${nextPage}`);
    if (!response.ok) throw new Error();
    const data = await response.json() as { content: Lot[]; last: boolean };
    setReviewed(data.content); setPage(nextPage); setLast(data.last);
  }
  useEffect(() => { load(0).catch(() => setError('Could not load reviewed lots.')); }, []);
  async function changePage(nextPage: number) {
    setBusy(true); setError('');
    try { await load(nextPage); setSelected(''); } catch { setError('Could not load reviewed lots.'); } finally { setBusy(false); }
  }
  async function review(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(''); setMessage('');
    try {
      const response = await mutate(`/api/v1/coordinator/harvest-lots/${encodeURIComponent(lotId.trim())}/review`, 'POST');
      if (!response.ok) { setError('Could not mark the lot as reviewed. Check the ID and your access.'); return; }
      const lot = await response.json() as Lot; await load(0); setReviewed(current => current.some(item => item.id === lot.id) ? current : [lot, ...current]); setSelected(lot.id); setLotId(''); setMessage('Lot marked as reviewed.');
    } catch { setError('Could not connect. Refresh the page before retrying.'); } finally { setBusy(false); }
  }
  async function publish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(''); setMessage('');
    try {
      const response = await mutate('/api/v1/coordinator/offers', 'POST', { lotId: selected, quantity, community, pickupLocation: pickup, orderDeadline: new Date(`${deadline}:00+05:30`).toISOString(), pickupStart: new Date(`${start}:00+05:30`).toISOString(), pickupEnd: new Date(`${end}:00+05:30`).toISOString() });
      if (!response.ok) { setError(response.status === 409 ? 'The quantity exceeds the lot’s remaining unallocated amount.' : 'Could not publish. Check the lot, quantity, dates and pickup details.'); return; }
      window.dispatchEvent(new Event('krushisetu:offers-changed'));
      setMessage('Offer published. Consumers can reserve before the deadline.'); setQuantity(''); setCommunity(''); setPickup(''); setDeadline(''); setStart(''); setEnd('');
    } catch { setError('Could not connect. Check the offer list before retrying.'); } finally { setBusy(false); }
  }
  return <div className="harvest-panel"><h3>Coordinator workspace</h3><p>After you review a farmer’s details and lot outside this app, enter the lot ID they shared. Marking a lot reviewed is an operational record, not a certification.</p>
    <form onSubmit={review}><label htmlFor="review-lot">Farmer’s lot ID</label><input id="review-lot" required value={lotId} onChange={e => setLotId(e.target.value)} /><button className="form-button" disabled={busy}>Mark lot reviewed</button></form>
    <h3>Publish a community offer</h3><p>Dates and times below are India time (IST). Consumers can reserve published offers before the ordering deadline.</p>
    <div className="harvest-pages"><button type="button" disabled={busy || page === 0} onClick={() => changePage(page - 1)}>Previous lots</button><span>Page {page + 1}</span><button type="button" disabled={busy || last} onClick={() => changePage(page + 1)}>Next lots</button></div>
    <form onSubmit={publish}><label htmlFor="offer-lot">Reviewed lot</label><select id="offer-lot" required value={selected} onChange={e => setSelected(e.target.value)}><option value="">Choose a lot</option>{reviewed.map(lot => <option key={lot.id} value={lot.id}>{lot.productName} · {lot.farmerName} · {lot.quantity} {lot.unit}</option>)}</select>
      <label htmlFor="offer-quantity">Offer quantity ({selectedLot?.unit === 'PIECE' ? 'pieces' : 'kg'})</label><input id="offer-quantity" required type="number" min={selectedLot?.unit === 'PIECE' ? '1' : '0.001'} step={selectedLot?.unit === 'PIECE' ? '1' : '0.001'} value={quantity} onChange={e => setQuantity(e.target.value)} />
      <label htmlFor="offer-community">Community name</label><input id="offer-community" required maxLength={100} value={community} onChange={e => setCommunity(e.target.value)} />
      <label htmlFor="offer-pickup">Pickup location</label><input id="offer-pickup" required maxLength={200} value={pickup} onChange={e => setPickup(e.target.value)} />
      <label htmlFor="offer-deadline">Ordering deadline (IST)</label><input id="offer-deadline" required type="datetime-local" value={deadline} onChange={e => setDeadline(e.target.value)} />
      <label htmlFor="offer-start">Pickup starts (IST)</label><input id="offer-start" required type="datetime-local" value={start} onChange={e => setStart(e.target.value)} />
      <label htmlFor="offer-end">Pickup ends (IST)</label><input id="offer-end" required type="datetime-local" value={end} onChange={e => setEnd(e.target.value)} />
      <button className="form-button" disabled={busy || !selected} type="submit">Publish offer</button></form>
    {error && <p className="form-error" role="alert">{error}</p>}{message && <p className="form-success" role="status">{message}</p>}
  </div>;
}
