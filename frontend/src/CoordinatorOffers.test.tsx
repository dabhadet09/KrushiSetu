import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import CoordinatorOffers from './CoordinatorOffers';

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
test('coordinator reviews a shared lot and publishes with IST times', async () => {
  const lot = { id: 'lot-1', productName: 'Tomato', farmerName: 'Asha', quantity: '10.000', unit: 'KG', pricePerUnit: '25.50' };
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ content: [], last: true }) }));
  const mutate = vi.fn(async (path: string) => path.endsWith('/review') ? new Response(JSON.stringify(lot), { status: 200 }) : new Response(null, { status: 201 }));
  render(<CoordinatorOffers mutate={mutate} />);
  fireEvent.change(screen.getByLabelText('Farmer’s lot ID'), { target: { value: 'lot-1' } });
  fireEvent.click(screen.getByRole('button', { name: 'Mark lot reviewed' }));
  expect(await screen.findByText('Lot marked as reviewed.')).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText(/Offer quantity/), { target: { value: '6' } });
  fireEvent.change(screen.getByLabelText('Community name'), { target: { value: 'Pune' } });
  fireEvent.change(screen.getByLabelText('Pickup location'), { target: { value: 'Hall' } });
  fireEvent.change(screen.getByLabelText('Ordering deadline (IST)'), { target: { value: '2099-01-01T10:00' } });
  fireEvent.change(screen.getByLabelText('Pickup starts (IST)'), { target: { value: '2099-01-01T12:00' } });
  fireEvent.change(screen.getByLabelText('Pickup ends (IST)'), { target: { value: '2099-01-01T13:00' } });
  fireEvent.click(screen.getByRole('button', { name: 'Publish offer' }));
  expect(await screen.findByText('Offer published. Consumers can reserve before the deadline.')).toBeInTheDocument();
  expect(mutate).toHaveBeenCalledWith('/api/v1/coordinator/offers', 'POST', expect.objectContaining({ lotId: 'lot-1', quantity: '6', orderDeadline: '2099-01-01T04:30:00.000Z' }));
});
