import { useLanguage } from './i18n';
import { FormEvent, useEffect, useState } from 'react';

type Product = { id: string; name: string };
type Lot = { id: string; productName: string; quantity: string; reservedQuantity: string; unit: 'KG' | 'PIECE'; harvestDate: string; grade: string; pricePerUnit: string };
type Page<T> = { content: T[]; last: boolean };
type Props = { mutate: (path: string, method: string, body?: unknown) => Promise<Response> };

export default function HarvestLots({ mutate }: Props) {
  const { t } = useLanguage();
  const [products, setProducts] = useState<Product[]>([]);
  const [lots, setLots] = useState<Lot[]>([]);
  const [page, setPage] = useState(0);
  const [last, setLast] = useState(true);
  const [productId, setProductId] = useState('');
  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState<'KG' | 'PIECE'>('KG');
  const [harvestDate, setHarvestDate] = useState('');
  const [grade, setGrade] = useState('UNSPECIFIED');
  const [price, setPrice] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());

  async function loadLots(nextPage: number) {
    const response = await fetch(`/api/v1/farmer/harvest-lots?page=${nextPage}`);
    if (!response.ok) throw new Error();
    const data = await response.json() as Page<Lot>;
    setLots(data.content); setLast(data.last); setPage(nextPage);
  }
  useEffect(() => {
    let active = true;
    Promise.all([fetch('/api/v1/products').then(async r => { if (!r.ok) throw new Error(); return r.json() as Promise<Page<Product>>; }), fetch('/api/v1/farmer/harvest-lots?page=0').then(async r => { if (!r.ok) throw new Error(); return r.json() as Promise<Page<Lot>>; })])
      .then(([catalog, result]) => { if (active) { setProducts(catalog.content); setLots(result.content); setLast(result.last); } })
      .catch(() => { if (active) setError('Could not load harvest lots. Please refresh and try again.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  async function changePage(nextPage: number) {
    setBusy(true); setError('');
    try { await loadLots(nextPage); } catch { setError('Could not load harvest lots. Please try again.'); } finally { setBusy(false); }
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(''); setMessage('');
    try {
      const response = await mutate('/api/v1/farmer/harvest-lots', 'POST', { productId, quantity, unit, harvestDate, grade, pricePerUnit: price });
      if (!response.ok) { setError(response.status === 401 ? 'Your session has expired. Sign in again.' : 'Could not add this lot. Check the quantity, price, date and product.'); return; }
      setQuantity(''); setPrice(''); setHarvestDate(''); setMessage('Harvest lot saved. It is not a public offer.');
      try { await loadLots(0); } catch { setError('Lot saved, but the list could not be refreshed. Reload the page to see it.'); }
    } catch { setError('Could not connect to the service. Check your connection before retrying.'); }
    finally { setBusy(false); }
  }
  return <div className="harvest-panel"><h3>{t('Your harvest lots')}</h3><p>{t('Lots are private. Share the lot ID with your coordinator if you want them to review it and create a community offer.')}</p>
    {loading ? <p>{t('Loading your lots…')}</p> : <>
      <form onSubmit={submit}>
        <label htmlFor="lot-product">{t('Produce')}</label><select id="lot-product" required value={productId} onChange={e => setProductId(e.target.value)}><option value="">{t('Choose produce')}</option>{products.map(p => <option key={p.id} value={p.id}>{t(p.name)}</option>)}</select>
        <label htmlFor="lot-quantity">{t('Available quantity')}</label><input id="lot-quantity" required type="number" min={unit === 'KG' ? '0.001' : '1'} step={unit === 'KG' ? '0.001' : '1'} max="999999999" value={quantity} onChange={e => setQuantity(e.target.value)} />
        <label htmlFor="lot-unit">{t('Unit')}</label><select id="lot-unit" value={unit} onChange={e => setUnit(e.target.value as 'KG' | 'PIECE')}><option value="KG">{t('kg')}</option><option value="PIECE">{t('pieces')}</option></select>
        <label htmlFor="lot-date">{t('Expected harvest date')}</label><input id="lot-date" required type="date" min={today} value={harvestDate} onChange={e => setHarvestDate(e.target.value)} />
        <label htmlFor="lot-grade">{t('Grade')} <span>{t('(farmer-reported)')}</span></label><select id="lot-grade" value={grade} onChange={e => setGrade(e.target.value)}><option value="UNSPECIFIED">{t('Not specified')}</option><option value="A">A</option><option value="B">B</option><option value="C">C</option></select>
        <label htmlFor="lot-price">{t('Expected price per')} {unit === 'KG' ? t('kg') : t('piece')} (₹)</label><input id="lot-price" required type="number" min="0.01" max="999999999" step="0.01" value={price} onChange={e => setPrice(e.target.value)} />
        <button className="form-button" type="submit" disabled={busy || products.length === 0}>{t(busy ? 'Please wait…' : 'Save harvest lot')}</button>
      </form>
      {lots.length === 0 ? <p className="harvest-empty">{t('No harvest lots on this page yet.')}</p> : <ul className="harvest-list">{lots.map(lot => <li key={lot.id}><strong>{t(lot.productName)}</strong><span>{lot.quantity} {lot.unit === 'KG' ? t('kg') : t('pieces')} · ₹{lot.pricePerUnit} {t('per')} {lot.unit === 'KG' ? t('kg') : t('piece')}</span><span>{t('Committed across offers (including picked up)')}: {lot.reservedQuantity} {lot.unit === 'KG' ? t('kg') : t('pieces')}</span><span>{t('Expected')} {lot.harvestDate} · {t('Grade')} {lot.grade === 'UNSPECIFIED' ? t('not specified') : lot.grade}</span><span>{t('Lot ID to share with your coordinator')}: <code>{lot.id}</code></span></li>)}</ul>}
      <div className="harvest-pages"><button type="button" onClick={() => changePage(page - 1)} disabled={busy || page === 0}>{t('Previous')}</button><span>{t('Page')} {page + 1}</span><button type="button" onClick={() => changePage(page + 1)} disabled={busy || last}>{t('Next')}</button></div>
    </>}
    {error && <p className="form-error" role="alert">{t(error)}</p>}{message && <p className="form-success" role="status">{t(message)}</p>}
  </div>;
}
