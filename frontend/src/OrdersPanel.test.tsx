import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import OrdersPanel from './OrdersPanel';

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
test('consumer can cancel a reservation and refresh the order history', async () => {
  const order = { id: 'order-1', status: 'RESERVED', productName: 'Tomato', farmerName: 'Asha', community: 'Pune', pickupLocation: 'Hall', unit: 'KG', quantity: '1.000', pricePerUnit: '25.50', subtotal: '25.50', fees: '0.00', discount: '0.00', total: '25.50', orderDeadline: '2099-01-01T04:30:00Z', pickupStart: '2099-01-01T06:30:00Z', pickupEnd: '2099-01-01T07:30:00Z' };
  let cancelled = false;
  const request = vi.fn(async (url: string) => {
    if (url === '/api/v1/auth/csrf') return { ok: true, json: async () => ({ token: 'csrf-token', headerName: 'X-CSRF-TOKEN' }) };
    if (url === '/api/v1/orders/order-1/cancel') { cancelled = true; return { ok: true }; }
    return { ok: true, json: async () => ({ content: [{ ...order, status: cancelled ? 'CANCELLED' : 'RESERVED' }], last: true }) };
  });
  vi.stubGlobal('fetch', request); render(<OrdersPanel />);
  expect(await screen.findByText('Tomato · Reserved')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Cancel reservation' }));
  expect(await screen.findByText('Tomato · Cancelled')).toBeInTheDocument();
  expect(screen.getByText('Reservation cancelled. No payment was taken.')).toBeInTheDocument();
  expect(request).toHaveBeenCalledWith('/api/v1/orders/order-1/cancel', expect.objectContaining({ method: 'POST', headers: expect.objectContaining({ 'X-CSRF-TOKEN': 'csrf-token' }) }));
});
