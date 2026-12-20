import { useCallback, useEffect, useRef, useState } from 'react';
import { mutation } from './api';
import { indiaTime } from './format';

type Order = { id: string; status: 'RESERVED' | 'CANCELLED'; productName: string; farmerName: string; community: string; pickupLocation: string; unit: string; quantity: string; pricePerUnit: string; subtotal: string; fees: string; discount: string; total: string; orderDeadline: string; pickupStart: string; pickupEnd: string; fulfillmentStatus?: string; paymentStatus?: string };

export default function OrdersPanel() {
  const [orders, setOrders] = useState<Order[]>([]); const [page, setPage] = useState(0); const [last, setLast] = useState(true);
  const [loading, setLoading] = useState(true); const [busy, setBusy] = useState(''); const [error, setError] = useState(''); const [message, setMessage] = useState('');
  const requestVersion = useRef(0); const mounted = useRef(false);
  const load = useCallback(async (target: number) => {
    const version = ++requestVersion.current;
    const response = await fetch(`/api/v1/orders?page=${target}`, { credentials: 'same-origin' });
    if (!response.ok) throw new Error();
    const data = await response.json() as { content: Order[]; last: boolean };
    if (mounted.current && version === requestVersion.current) { setOrders(data.content); setLast(data.last); setPage(target); }
  }, []);
  useEffect(() => {
    mounted.current = true;
    load(0).catch(() => { if (mounted.current) setError('Could not load orders. Please sign in again or refresh.'); }).finally(() => { if (mounted.current) setLoading(false); });
    const refresh = () => { load(0).catch(() => setError('Could not refresh orders.')); };
    window.addEventListener('krushisetu:orders-changed', refresh);
    return () => { mounted.current = false; requestVersion.current++; window.removeEventListener('krushisetu:orders-changed', refresh); };
  }, [load]);
  async function changePage(target: number) { setBusy('page'); setError(''); try { await load(target); } catch { setError('Could not load orders.'); } finally { setBusy(''); } }
  async function cancel(order: Order) {
    setBusy(order.id); setError(''); setMessage('');
    try {
      const response = await mutation(`/api/v1/orders/${order.id}/cancel`, 'POST');
      if (!response.ok) { setError(response.status === 409 ? 'The cancellation deadline has passed.' : 'Could not cancel. Check your session and try again.'); return; }
      setMessage('Reservation cancelled. No payment was taken.'); await load(page); window.dispatchEvent(new Event('krushisetu:offers-changed'));
    } catch { setError('The result may be uncertain. Refresh your order history before trying again.'); } finally { setBusy(''); }
  }
  return <div className="harvest-panel" id="orders"><h3>Your reservations</h3><p>Cancel before the ordering deadline. These are development reservations; no payment is taken.</p>
    {loading ? <p>Loading reservations…</p> : orders.length === 0 ? <p>No reservations on this page.</p> : <ul className="harvest-list">{orders.map(order => <li key={order.id}>
      <strong>{order.productName} · {order.status === 'RESERVED' ? 'Reserved' : 'Cancelled'}</strong>
      <span>{order.quantity} {order.unit === 'KG' ? 'kg' : 'pieces'} × ₹{order.pricePerUnit} · Subtotal ₹{order.subtotal}</span>
      <span>Pickup: {(order.fulfillmentStatus ?? 'NOT_STARTED').replaceAll('_', ' ')} · Mock payment: {order.paymentStatus === 'MOCK_RECORDED' ? 'recorded' : 'not recorded'} (no money taken)</span><span>Fees ₹{order.fees} · Discount ₹{order.discount} · Total ₹{order.total}</span><span>Farmer: {order.farmerName} · {order.community} · {order.pickupLocation}</span>
      <span>Cancel before {indiaTime(order.orderDeadline)} · Pickup {indiaTime(order.pickupStart)} – {indiaTime(order.pickupEnd)}</span>
      {order.status === 'RESERVED' && (new Date(order.orderDeadline).getTime() > Date.now() ? <button type="button" className="text-button" disabled={!!busy} onClick={() => cancel(order)}>Cancel reservation</button> : <span>Cancellation window closed.</span>)}
    </li>)}</ul>}
    {!loading && <div className="harvest-pages"><button type="button" disabled={!!busy || page === 0} onClick={() => changePage(page - 1)}>Previous orders</button><span>Page {page + 1}</span><button type="button" disabled={!!busy || last} onClick={() => changePage(page + 1)}>Next orders</button></div>}
    {error && <p className="form-error" role="alert">{error}</p>}{message && <p className="form-success" role="status">{message}</p>}
  </div>;
}
