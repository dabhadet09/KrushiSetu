import { useEffect, useState } from 'react';
import { indiaTime } from './format';
type Demand = { community: string; productName: string; unit: string; orderDeadline: string; pickupStart: string; pickupEnd: string; pickupLocation: string; quantity: string; reservationCount: number };
export default function DemandPanel() {
  const [rows, setRows] = useState<Demand[]>([]); const [page, setPage] = useState(0); const [last, setLast] = useState(true);
  const [loading, setLoading] = useState(true); const [error, setError] = useState(false);
  useEffect(() => {
    const controller = new AbortController(); setLoading(true); setError(false);
    fetch(`/api/v1/coordinator/demand?page=${page}`, { signal: controller.signal }).then(async response => { if (!response.ok) throw new Error(); const data = await response.json() as { content: Demand[]; last: boolean }; setRows(data.content); setLast(data.last); })
      .catch(() => { if (!controller.signal.aborted) setError(true); }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [page]);
  return <div className="harvest-panel"><h3>Community demand</h3><p>Active reservations for your offers, grouped by community, produce, unit, pickup location and window.</p>
    {loading ? <p>Loading demand…</p> : error ? <p role="alert">Could not load demand.</p> : !rows.length ? <p>No active reservations yet.</p> : <ul className="harvest-list">{rows.map(row => <li key={`${row.community}-${row.productName}-${row.unit}-${row.orderDeadline}-${row.pickupStart}-${row.pickupEnd}-${row.pickupLocation}`}><strong>{row.community} · {row.productName}</strong><span>{row.quantity} {row.unit === 'KG' ? 'kg' : 'pieces'} · {row.reservationCount} reservations</span><span>{row.pickupLocation} · Deadline {indiaTime(row.orderDeadline)} · Pickup {indiaTime(row.pickupStart)} – {indiaTime(row.pickupEnd)}</span></li>)}</ul>}
    {!loading && !error && <div className="harvest-pages"><button type="button" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous demand</button><span>Page {page + 1}</span><button type="button" disabled={last} onClick={() => setPage(page + 1)}>Next demand</button></div>}
  </div>;
}
