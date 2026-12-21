import { useLanguage } from './i18n';
import { useCallback, useEffect, useState } from 'react';
import { mutation } from './api';
import { indiaTime } from './format';

type Order = { id: string; consumerName: string; productName: string; community: string; pickupLocation: string; quantity: string; unit: string; total: string; status: 'RESERVED' | 'CANCELLED'; fulfillmentStatus: 'NOT_STARTED' | 'READY_FOR_PICKUP' | 'PICKED_UP'; orderDeadline: string; pickupStart: string; paymentStatus: string; settlementStatus: string; settlementAmount: string | null };
type Pending = { key: string; amount?: string };
export default function CoordinatorFulfillment({ accountId }: { accountId: string }) {
  const { t, language } = useLanguage();
  const [orders, setOrders] = useState<Order[]>([]); const [page, setPage] = useState(0); const [last, setLast] = useState(true);
  const [loading, setLoading] = useState(true); const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const [message, setMessage] = useState('');
  const [pendingAmount, setPendingAmount] = useState('');
  const [amounts, setAmounts] = useState<Record<string, string>>({});
  const load = useCallback(async (target: number) => {
    const response = await fetch(`/api/v1/coordinator/orders?page=${target}`, { credentials: 'same-origin' });
    if (!response.ok) throw new Error(); const data = await response.json() as { content: Order[]; last: boolean };
    if (!Array.isArray(data.content)) throw new Error(); setOrders(data.content); setLast(data.last); setPage(target);
  }, []);
  useEffect(() => { load(0).catch(() => setError('Could not load pickup orders.')).finally(() => setLoading(false)); }, [load]);
  async function changePage(target: number) { setBusy(true); setError(''); try { await load(target); } catch { setError('Could not load pickup orders.'); } finally { setBusy(false); } }
  async function transition(order: Order, status: string) {
    setBusy(true); setError(''); setMessage('');
    try { const response = await mutation(`/api/v1/coordinator/orders/${order.id}/fulfillment`, 'POST', { status });
      if (!response.ok) { setError(response.status === 409 ? 'This step is not available yet. Check the ordering deadline and pickup time, then refresh.' : 'Could not update pickup. Check your session.'); return; }
      await load(page); setMessage('Pickup status updated.');
    } catch { setError('The result may be uncertain. Refresh the list and retry the same step.'); } finally { setBusy(false); }
  }
  async function record(order: Order, kind: 'payment' | 'settlement') {
    setBusy(true); setError(''); setMessage(''); const storageKey = `krushisetu:mock-${kind}:${accountId}:${order.id}`;
    try { let pending = JSON.parse(sessionStorage.getItem(storageKey) || 'null') as Pending | null;
      if (!pending) { pending = { key: crypto.randomUUID(), ...(kind === 'settlement' ? { amount: amounts[order.id] } : {}) }; sessionStorage.setItem(storageKey, JSON.stringify(pending)); }
      if (kind === 'settlement' && pending.amount !== amounts[order.id]) { setPendingAmount(pending.amount ?? ''); setError('A previous attempt used ₹{amount}. Enter that amount to safely retry, then refresh the list.'); return; }
      const response = await mutation(`/api/v1/coordinator/orders/${order.id}/mock-${kind}`, 'POST', kind === 'settlement' ? { payoutAmount: pending.amount } : undefined, { 'Idempotency-Key': pending.key });
      if (!response.ok) { if ([400, 401, 403, 404, 409, 422].includes(response.status)) sessionStorage.removeItem(storageKey); setError('Could not record this mock entry. Refresh the list, check the amount and required steps, then retry.'); return; }
      await response.json(); sessionStorage.removeItem(storageKey); await load(page); setMessage(kind === 'payment' ? 'Mock payment recorded. No money moved.' : 'Mock settlement recorded. No money moved.');
    } catch { setError('The result may be uncertain. Refresh the list and retry using the same amount.'); } finally { setBusy(false); }
  }
  return <div className="harvest-panel"><h3>{t('Pickup and mock records')}</h3><p>{t('Only your assigned orders appear here. Mock payments and settlements are development records: no money moves.')}</p>
    {loading ? <p>{t('Loading pickup orders…')}</p> : orders.length === 0 ? <p>{t('No orders on this page.')}</p> : <ul className="harvest-list">{orders.map(order => <li key={order.id}>
      <strong>{t(order.productName)} · {order.consumerName} · {t(order.status === 'CANCELLED' ? 'Cancelled' : order.fulfillmentStatus.replaceAll('_', ' '))}</strong>
      <span>{order.quantity} {order.unit === 'KG' ? t('kg') : t('pieces')} · ₹{order.total} · {order.community} · {order.pickupLocation}</span>
      <span>{t('Ordering closes')} {indiaTime(order.orderDeadline, language)} · {t('Pickup starts')} {indiaTime(order.pickupStart, language)}</span>
      <span>{t('Mock payment')}: {t(order.paymentStatus === 'MOCK_RECORDED' ? 'recorded' : 'not recorded')} · {t('Mock settlement')}: {order.settlementStatus === 'MOCK_RECORDED' ? `₹${order.settlementAmount} ${t('recorded')}` : t('not recorded')}</span>
      {order.status === 'RESERVED' && order.fulfillmentStatus === 'NOT_STARTED' && <button type="button" className="text-button" disabled={busy || Date.now() < new Date(order.orderDeadline).getTime()} onClick={() => transition(order, 'READY_FOR_PICKUP')}>{t('Mark ready for pickup')}</button>}
      {order.status === 'RESERVED' && order.fulfillmentStatus === 'READY_FOR_PICKUP' && <button type="button" className="text-button" disabled={busy || Date.now() < new Date(order.pickupStart).getTime()} onClick={() => transition(order, 'PICKED_UP')}>{t('Mark picked up')}</button>}
      {order.status === 'RESERVED' && order.fulfillmentStatus !== 'NOT_STARTED' && order.paymentStatus !== 'MOCK_RECORDED' && <button type="button" className="text-button" disabled={busy} onClick={() => record(order, 'payment')}>{t('Record mock payment')}</button>}
      {order.status === 'RESERVED' && order.fulfillmentStatus === 'PICKED_UP' && order.paymentStatus === 'MOCK_RECORDED' && order.settlementStatus !== 'MOCK_RECORDED' && <form onSubmit={e => { e.preventDefault(); void record(order, 'settlement'); }}><label htmlFor={`settlement-${order.id}`}>{t('Mock farmer settlement amount (₹)')}</label><input id={`settlement-${order.id}`} type="number" min="0.01" max={order.total} step="0.01" required value={amounts[order.id] ?? ''} onChange={e => setAmounts({ ...amounts, [order.id]: e.target.value })} /><button className="form-button" disabled={busy} type="submit">{t('Record mock settlement')}</button></form>}
    </li>)}</ul>}
    {!loading && <div className="harvest-pages"><button type="button" disabled={busy || page === 0} onClick={() => changePage(page - 1)}>{t('Previous pickup orders')}</button><span>{t('Page')} {page + 1}</span><button type="button" disabled={busy || last} onClick={() => changePage(page + 1)}>{t('Next pickup orders')}</button></div>}
    {error && <p className="form-error" role="alert">{t(error).replace('{amount}', pendingAmount)}</p>}{message && <p className="form-success" role="status">{t(message)}</p>}
  </div>;
}
