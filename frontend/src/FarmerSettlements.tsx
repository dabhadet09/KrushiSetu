import { useLanguage } from './i18n';
import { useEffect, useState } from 'react';
import { indiaTime } from './format';
type Settlement = { id: string; productName: string; community: string; amount: string; recordedAt: string };
export default function FarmerSettlements() {
  const { t, language } = useLanguage();
  const [items, setItems] = useState<Settlement[]>([]); const [page, setPage] = useState(0); const [last, setLast] = useState(true); const [loading, setLoading] = useState(true); const [error, setError] = useState('');
  useEffect(() => { const controller = new AbortController(); setLoading(true); setError('');
    fetch(`/api/v1/farmer/settlements?page=${page}`, { credentials: 'same-origin', signal: controller.signal }).then(async response => {
      if (!response.ok) throw new Error(); const data = await response.json() as { content: Settlement[]; last: boolean }; if (!Array.isArray(data.content)) throw new Error(); setItems(data.content); setLast(data.last);
    }).catch(() => { if (!controller.signal.aborted) setError('Could not load mock settlements.'); }).finally(() => { if (!controller.signal.aborted) setLoading(false); }); return () => controller.abort();
  }, [page]);
  return <div className="harvest-panel"><h3>{t('Mock settlements')}</h3><p>{t('These are development records only. No farmer payout or money transfer has occurred.')}</p>
    {loading ? <p>{t('Loading mock settlements…')}</p> : items.length === 0 ? <p>{t('No mock settlements on this page.')}</p> : <ul className="harvest-list">{items.map(item => <li key={item.id}><strong>{t(item.productName)} · {item.community}</strong><span>{t('Mock amount')} ₹{item.amount} · {t('Recorded')} {indiaTime(item.recordedAt, language)}</span></li>)}</ul>}
    <div className="harvest-pages"><button type="button" disabled={loading || page === 0} onClick={() => setPage(page - 1)}>{t('Previous settlements')}</button><span>{t('Page')} {page + 1}</span><button type="button" disabled={loading || last} onClick={() => setPage(page + 1)}>{t('Next settlements')}</button></div>{error && <p className="form-error" role="alert">{t(error)}</p>}
  </div>;
}
