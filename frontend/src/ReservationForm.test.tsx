import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import ReservationForm from './ReservationForm';
import { reservationTotal } from './format';

afterEach(() => { cleanup(); sessionStorage.clear(); vi.unstubAllGlobals(); });
test('calculates totals using exact decimal rounding', () => {
  expect(reservationTotal('1.005', '25.50', 'KG')).toBe('25.63');
  expect(reservationTotal('1.5', '25.50', 'PIECE')).toBeNull();
  expect(reservationTotal('0.001', '0.01', 'KG')).toBeNull();
});
test('a failed response preserves and reuses the same key and quantity', async () => {
  const request = vi.fn(async (url: string) => {
    if (url === '/api/v1/auth/csrf') return { ok: true, json: async () => ({ token: 'csrf-token', headerName: 'X-CSRF-TOKEN' }) };
    if (request.mock.calls.filter(call => call[0] === '/api/v1/orders').length === 1) throw new Error('network lost');
    return { ok: true, json: async () => ({ id: 'order-1', status: 'RESERVED', total: '25.63' }) };
  });
  vi.stubGlobal('fetch', request);
  const props = { offerId: 'offer-1', consumerId: 'consumer-1', available: '10.000', unit: 'KG', price: '25.50' };
  const rendered = render(<ReservationForm {...props} />);
  fireEvent.change(screen.getByLabelText('Quantity (kg)'), { target: { value: '1.005' } });
  expect(screen.getByText(/Estimated total: ₹25.63/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Reserve produce' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('uncertain');
  const pending = JSON.parse(sessionStorage.getItem('krushisetu:reservation:consumer-1:offer-1')!);
  rendered.unmount(); render(<ReservationForm {...props} />);
  expect(screen.getByLabelText('Quantity (kg)')).toHaveValue(1.005);
  fireEvent.click(screen.getByRole('button', { name: 'Retry same reservation' }));
  expect(await screen.findByText('Reserved. Total ₹25.63; no payment was taken.')).toBeInTheDocument();
  const posts = request.mock.calls.filter(call => call[0] === '/api/v1/orders');
  expect(posts).toHaveLength(2);
  expect((posts[1] as unknown as [string, RequestInit])[1].headers).toEqual(expect.objectContaining({ 'Idempotency-Key': pending.key }));
  await waitFor(() => expect(sessionStorage.getItem('krushisetu:reservation:consumer-1:offer-1')).toBeNull());
});
