import { useEffect, useState } from 'react';
import { useLanguage } from './i18n';

type Product = { id: string; name: string };
type Page = { content: Product[]; last: boolean };

export default function ProductCatalog() {
  const { t } = useLanguage();
  const [products, setProducts] = useState<Product[]>([]);
  const [page, setPage] = useState(0);
  const [last, setLast] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  useEffect(() => {
    const controller = new AbortController(); setLoading(true); setError(false);
    fetch(`/api/v1/products?page=${page}`, { signal: controller.signal })
      .then(async response => { if (!response.ok) throw new Error(); const data = await response.json() as Page; if (!Array.isArray(data.content)) throw new Error(); setProducts(data.content); setLast(data.last); })
      .catch(() => { if (!controller.signal.aborted) setError(true); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [page]);
  return <section className="catalog-section" id="produce" aria-labelledby="catalog-heading"><p className="eyebrow">{t('PRODUCE CATALOG')}</p><h2 id="catalog-heading">{t('A starting point for the harvest.')}</h2><p>{t('These are catalog categories, not currently available offers. Community ordering is still in development.')}</p>
    {loading ? <p>{t('Loading produce…')}</p> : error ? <p role="alert">{t('The produce catalog is unavailable. Please try again later.')}</p> : products.length ? <ul className="catalog-list">{products.map(p => <li key={p.id}>{t(p.name)}</li>)}</ul> : <p>{t('No produce categories yet.')}</p>}
    {!loading && !error && <div className="harvest-pages"><button type="button" disabled={page === 0} onClick={() => setPage(page - 1)}>{t('Previous')}</button><span>{t('Page')} {page + 1}</span><button type="button" disabled={last} onClick={() => setPage(page + 1)}>{t('Next')}</button></div>}
  </section>;
}
