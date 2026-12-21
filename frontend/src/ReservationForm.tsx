import { FormEvent, useState } from 'react';
import { mutation } from './api';
import { reservationTotal } from './format';
import { useLanguage } from './i18n';

type Props = { offerId: string; consumerId: string; available: string; unit: string; price: string };
type Pending = { key: string; quantity: string };

export default function ReservationForm({ offerId, consumerId, available, unit, price }: Props) {
  const { t } = useLanguage();
  const storageKey = `krushisetu:reservation:${consumerId}:${offerId}`;
  const [pending, setPending] = useState<Pending | null>(() => {
    try { const value = sessionStorage.getItem(storageKey); if (!value) return null; const parsed = JSON.parse(value) as Pending; return typeof parsed.key === 'string' && typeof parsed.quantity === 'string' ? parsed : null; } catch { return null; }
  });
  const [quantity, setQuantity] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [messageAmount, setMessageAmount] = useState('');
  const [error, setError] = useState('');
  const total = reservationTotal(pending?.quantity ?? quantity, price, unit);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(''); setMessage('');
    let attempt = pending;
    try {
      if (!attempt) {
        if (!reservationTotal(quantity, price, unit)) { setError('Enter a valid quantity with a total of at least ₹0.01.'); return; }
        attempt = { key: crypto.randomUUID(), quantity };
        // Persist before sending, so a retry in this tab reuses the same key.
        sessionStorage.setItem(storageKey, JSON.stringify(attempt)); setPending(attempt);
      }
      const response = await mutation('/api/v1/orders', 'POST', { offerId, quantity: attempt.quantity }, { 'Idempotency-Key': attempt.key });
      if (!response.ok) {
        let detail = ''; try { detail = (await response.json() as { detail?: string }).detail ?? ''; } catch { /* response may be empty */ }
        if (response.status === 400 || response.status === 404 || (response.status === 409 && (detail === 'Insufficient available quantity' || detail === 'Ordering deadline has passed'))) {
          sessionStorage.removeItem(storageKey); setPending(null);
          setError(response.status === 409 ? 'This offer no longer has enough quantity or its deadline has passed.' : 'Could not reserve. Check the quantity and offer.');
        } else setError('The result is uncertain or your session expired. Check your order history and retry this same reservation after signing in.');
        return;
      }
      const order = await response.json() as { id: string; status: string; total: string };
      if (!order.id || !['RESERVED', 'CANCELLED'].includes(order.status) || typeof order.total !== 'string') throw new Error('Invalid order response');
      sessionStorage.removeItem(storageKey); setPending(null); setQuantity('');
      setMessageAmount(order.total); setMessage(order.status === 'CANCELLED' ? 'This earlier reservation was cancelled. No new order was created.' : 'Reserved. Total ₹{amount}; no payment was taken.');
      window.dispatchEvent(new Event('krushisetu:offers-changed')); window.dispatchEvent(new Event('krushisetu:orders-changed'));
    } catch { setError('The result may be uncertain. Check your order history, then retry this same reservation in this tab.'); }
    finally { setBusy(false); }
  }
  return <form className="reservation-form" onSubmit={submit}>
    <label htmlFor={`quantity-${offerId}`}>{t('Quantity')} ({t(unit === 'KG' ? 'kg' : 'pieces')})</label>
    <input id={`quantity-${offerId}`} type="number" required min={unit === 'KG' ? '0.001' : '1'} step={unit === 'KG' ? '0.001' : '1'} max={pending ? undefined : available} value={pending?.quantity ?? quantity} disabled={!!pending || busy} onChange={e => setQuantity(e.target.value)} />
    <p>{t('Estimated total')}: {total ? `₹${total}` : t('enter a quantity')} · {t('Fees')} ₹0.00 · {t('No payment taken')}</p>
    {pending && <p>{t('A previous attempt is pending. Retry the same quantity or check your order history before making another reservation.')}</p>}
    <button className="form-button" disabled={busy || (!pending && Number(available) <= 0)} type="submit">{t(busy ? 'Please wait…' : pending ? 'Retry same reservation' : Number(available) <= 0 ? 'Fully reserved' : 'Reserve produce')}</button>
    {error && <p className="form-error" role="alert">{t(error)}</p>}{message && <p className="form-success" role="status">{t(message).replace('{amount}', messageAmount)}</p>}
  </form>;
}
