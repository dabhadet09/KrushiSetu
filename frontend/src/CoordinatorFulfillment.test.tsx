import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import CoordinatorFulfillment from './CoordinatorFulfillment';
afterEach(() => { cleanup(); vi.unstubAllGlobals(); sessionStorage.clear(); });
test('records a mock payment with a retry key and shows its result', async () => {
  let paid = false; const calls: { url: string; options?: RequestInit }[] = [];
  vi.stubGlobal('fetch', vi.fn(async (url: string, options?: RequestInit) => {
    calls.push({ url, options });
    if (url.includes('/auth/csrf')) return { ok: true, json: async () => ({ token: 'csrf', headerName: 'X-CSRF-TOKEN' }) };
    if (url.endsWith('/mock-payment')) { paid = true; return { ok: true, json: async () => ({ status: 'MOCK_RECORDED' }) }; }
    return { ok: true, json: async () => ({ content: [{ id: 'order-1', consumerName: 'Riya', productName: 'Tomato', community: 'Pune', pickupLocation: 'Hall', quantity: '1', unit: 'KG', total: '25.50', status: 'RESERVED', fulfillmentStatus: 'READY_FOR_PICKUP', orderDeadline: '2020-01-01T00:00:00Z', pickupStart: '2020-01-02T00:00:00Z', paymentStatus: paid ? 'MOCK_RECORDED' : 'NOT_RECORDED', settlementStatus: 'NOT_RECORDED' }], last: true }) };
  }));
  render(<CoordinatorFulfillment accountId="coordinator-1" />);
  fireEvent.click(await screen.findByRole('button', { name: 'Record mock payment' }));
  expect(await screen.findByText('Mock payment recorded. No money moved.')).toBeInTheDocument();
  const sent = calls.find(call => call.url.endsWith('/mock-payment'));
  expect(sent?.options?.headers).toEqual(expect.objectContaining({ 'Idempotency-Key': expect.any(String) }));
  await waitFor(() => expect(screen.queryByRole('button', { name: 'Record mock payment' })).not.toBeInTheDocument());
});
