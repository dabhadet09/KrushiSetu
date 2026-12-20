import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import OfferBoard from './OfferBoard';

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
test('refreshes public offers after publication', async () => {
  const offer = { id: '1', productName: 'Tomato', farmerName: 'Asha', quantity: '6.000', unit: 'KG', pricePerUnit: '25.50', harvestDate: '2099-01-01', grade: 'A', community: 'Pune', pickupLocation: 'Hall', orderDeadline: '2099-01-01T04:30:00Z', pickupStart: '2099-01-01T06:30:00Z', pickupEnd: '2099-01-01T07:30:00Z' };
  const fetchMock = vi.fn().mockResolvedValueOnce({ ok: true, json: async () => ({ content: [], last: true }) }).mockResolvedValue({ ok: true, json: async () => ({ content: [offer], last: true }) });
  vi.stubGlobal('fetch', fetchMock);
  render(<OfferBoard />);
  expect(await screen.findByText('No community offers are open right now.')).toBeInTheDocument();
  act(() => { window.dispatchEvent(new Event('krushisetu:offers-changed')); });
  expect(await screen.findByText('Tomato')).toBeInTheDocument();
  expect(screen.getByText(/₹25.50/)).toBeInTheDocument();
});
