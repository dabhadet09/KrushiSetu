import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import HarvestLots from './HarvestLots';
import OrdersPanel from './OrdersPanel';
import CoordinatorFulfillment from './CoordinatorFulfillment';
import { LanguageProvider, useLanguage } from './i18n';

function SwitchLanguage() {
  const { setLanguage } = useLanguage();
  return <><button type="button" onClick={() => setLanguage('mr')}>मराठी</button><button type="button" onClick={() => setLanguage('en')}>English</button></>;
}
afterEach(() => { cleanup(); vi.unstubAllGlobals(); localStorage.clear(); sessionStorage.clear(); document.documentElement.lang = 'en'; });

test('farmer form and validation error change language without losing input', async () => {
  vi.stubGlobal('fetch', vi.fn(async (url: string) => ({ ok: true, json: async () => url.includes('products') ? { content: [{ id: 'tomato', name: 'Tomato' }], last: true } : { content: [], last: true } })));
  const mutate = vi.fn().mockResolvedValue({ ok: false, status: 400 });
  render(<LanguageProvider><SwitchLanguage /><HarvestLots mutate={mutate} /></LanguageProvider>);
  await screen.findByText('No harvest lots on this page yet.');
  fireEvent.click(screen.getByRole('button', { name: 'मराठी' }));
  fireEvent.change(screen.getByLabelText('शेतीमाल'), { target: { value: 'tomato' } });
  fireEvent.change(screen.getByLabelText('उपलब्ध प्रमाण'), { target: { value: '2' } });
  fireEvent.change(screen.getByLabelText('अपेक्षित काढणीची तारीख'), { target: { value: '2099-01-01' } });
  fireEvent.change(screen.getByLabelText(/अपेक्षित दर प्रति/), { target: { value: '25.50' } });
  fireEvent.click(screen.getByRole('button', { name: 'शेतीमाल गट जतन करा' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('गट जोडता आला नाही');
  fireEvent.click(screen.getByRole('button', { name: 'English' }));
  expect(screen.getByRole('alert')).toHaveTextContent('Could not add this lot.');
  expect(screen.getByLabelText('Available quantity')).toHaveValue(2);
});

test('consumer history translates pickup and simulated payment status', async () => {
  localStorage.setItem('krushisetu-language', 'mr');
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => ({ last: true, content: [{ id: 'o', status: 'RESERVED', productName: 'Tomato', farmerName: 'Demo Farmer', community: 'Demo', pickupLocation: 'Hall', unit: 'KG', quantity: '1', pricePerUnit: '25.50', subtotal: '25.50', fees: '0.00', discount: '0.00', total: '25.50', fulfillmentStatus: 'READY_FOR_PICKUP', paymentStatus: 'MOCK_RECORDED', orderDeadline: '2099-01-01T00:00:00Z', pickupStart: '2099-01-02T00:00:00Z', pickupEnd: '2099-01-02T02:00:00Z' }] }) })));
  render(<LanguageProvider><OrdersPanel /></LanguageProvider>);
  expect(await screen.findByText(/संकलनासाठी तयार/)).toHaveTextContent('नमुना पेमेंट');
  expect(screen.getByRole('button', { name: 'आरक्षण रद्द करा' })).toBeInTheDocument();
});

test('coordinator retry warning keeps its amount when language changes', async () => {
  localStorage.setItem('krushisetu-language', 'mr');
  sessionStorage.setItem('krushisetu:mock-settlement:coordinator:order-1', JSON.stringify({ key: 'saved-key', amount: '19.50' }));
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => ({ last: true, content: [{ id: 'order-1', consumerName: 'Demo Consumer', productName: 'Tomato', community: 'Demo', pickupLocation: 'Hall', quantity: '1', unit: 'KG', total: '25.50', status: 'RESERVED', fulfillmentStatus: 'PICKED_UP', orderDeadline: '2020-01-01T00:00:00Z', pickupStart: '2020-01-02T00:00:00Z', paymentStatus: 'MOCK_RECORDED', settlementStatus: 'NOT_RECORDED' }] }) })));
  render(<LanguageProvider><SwitchLanguage /><CoordinatorFulfillment accountId="coordinator" /></LanguageProvider>);
  const input = await screen.findByLabelText('शेतकऱ्याच्या नमुना हिशोबाची रक्कम (₹)');
  fireEvent.change(input, { target: { value: '10.00' } });
  fireEvent.click(screen.getByRole('button', { name: 'नमुना हिशोब नोंदवा' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('मागील प्रयत्नात ₹19.50');
  fireEvent.click(screen.getByRole('button', { name: 'English' }));
  expect(screen.getByRole('alert')).toHaveTextContent('A previous attempt used ₹19.50');
  expect(sessionStorage.getItem('krushisetu:mock-settlement:coordinator:order-1')).toContain('saved-key');
});
