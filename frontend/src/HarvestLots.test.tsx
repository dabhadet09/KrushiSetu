import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import HarvestLots from './HarvestLots';

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
test('farmer can save a private lot with decimal values', async () => {
  vi.stubGlobal('fetch', vi.fn(async (url: string) => ({ ok: true, json: async () => url.includes('products') ? { content: [{ id: 'tomato', name: 'Tomato' }], last: true } : { content: [], last: true } })));
  const mutate = vi.fn().mockResolvedValue({ ok: true });
  render(<HarvestLots mutate={mutate} />);
  await screen.findByText('No harvest lots on this page yet.');
  fireEvent.change(screen.getByLabelText('Produce'), { target: { value: 'tomato' } });
  fireEvent.change(screen.getByLabelText('Available quantity'), { target: { value: '12.125' } });
  fireEvent.change(screen.getByLabelText('Expected harvest date'), { target: { value: '2099-01-01' } });
  fireEvent.change(screen.getByLabelText(/Expected price/), { target: { value: '25.50' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save harvest lot' }));
  expect(await screen.findByText('Harvest lot saved. It is not a public offer.')).toBeInTheDocument();
  expect(mutate).toHaveBeenCalledWith('/api/v1/farmer/harvest-lots', 'POST', expect.objectContaining({ productId: 'tomato', quantity: '12.125', pricePerUnit: '25.50', unit: 'KG' }));
});
test('shows reserved quantity for a farmer’s own lot', async () => {
  vi.stubGlobal('fetch', vi.fn(async (url: string) => ({ ok: true, json: async () => url.includes('products') ? { content: [{ id: 'tomato', name: 'Tomato' }], last: true } : { content: [{ id: 'lot-1', productName: 'Tomato', quantity: '10.000', reservedQuantity: '3.000', unit: 'KG', harvestDate: '2099-01-01', grade: 'A', pricePerUnit: '25.50' }], last: true } })));
  render(<HarvestLots mutate={vi.fn()} />);
  expect(await screen.findByText('Committed across offers (including picked up): 3.000 kg')).toBeInTheDocument();
});
