import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import AccountPanel from './AccountPanel';

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

test('a farmer can register, sign in and edit a profile through the API', async () => {
  const profile = { id: '1', email: 'farmer@example.com', role: 'FARMER', displayName: 'Asha', farmName: null, locality: null };
  const request = vi.fn(async (url: string, options?: RequestInit) => {
    if (url === '/api/v1/me' && !options?.method) return { ok: false, status: 401 };
    if (url === '/api/v1/auth/csrf') return { ok: true, json: async () => ({ token: 'test-token', headerName: 'X-CSRF-TOKEN' }) };
    if (url === '/api/v1/auth/register') return { ok: true, status: 201 };
    if (url === '/api/v1/auth/login') return { ok: true, json: async () => profile };
    if (url === '/api/v1/me' && options?.method === 'PUT') return { ok: true, json: async () => ({ ...profile, farmName: 'Green Farm' }) };
    return { ok: false, status: 500 };
  });
  vi.stubGlobal('fetch', request);
  render(<AccountPanel />);
  fireEvent.click(await screen.findByRole('button', { name: 'Create account' }));
  fireEvent.change(screen.getByLabelText('Your name'), { target: { value: 'Asha' } });
  fireEvent.change(screen.getByLabelText('I am a'), { target: { value: 'FARMER' } });
  fireEvent.change(screen.getByLabelText('Email address'), { target: { value: 'farmer@example.com' } });
  fireEvent.change(screen.getByLabelText(/Password/), { target: { value: 'sample-password' } });
  fireEvent.click(screen.getByRole('button', { name: 'Create account' }));
  expect(await screen.findByText('Welcome, Asha')).toBeInTheDocument();
  expect(request).toHaveBeenCalledWith('/api/v1/auth/register', expect.objectContaining({ method: 'POST', headers: expect.objectContaining({ 'X-CSRF-TOKEN': 'test-token' }) }));
  fireEvent.change(screen.getByLabelText(/Farm name/), { target: { value: 'Green Farm' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save profile' }));
  expect(await screen.findByText('Profile saved.')).toBeInTheDocument();
  await waitFor(() => expect(request).toHaveBeenCalledWith('/api/v1/me', expect.objectContaining({ method: 'PUT', body: expect.stringContaining('Green Farm') })));
});
