import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import App from './App';
import { LanguageProvider } from './i18n';
afterEach(() => { cleanup(); localStorage.clear(); document.documentElement.lang = 'en'; vi.unstubAllGlobals(); });
test('switches public and account text to Marathi and remembers the choice', async () => {
  vi.stubGlobal('fetch', vi.fn(async (url: string) => {
    if (url.includes('/health')) return { ok: true, json: async () => ({ status: 'UP' }) };
    if (url.includes('/me')) return { ok: false, status: 401 };
    return { ok: true, json: async () => ({ content: [], last: true }) };
  }));
  const view = render(<LanguageProvider><App /></LanguageProvider>);
  fireEvent.change(screen.getByLabelText('Language / भाषा'), { target: { value: 'mr' } });
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('शेताशी जवळीक.');
  expect(await screen.findByLabelText('ईमेल पत्ता')).toBeInTheDocument();
  expect(document.documentElement.lang).toBe('mr');
  await waitFor(() => expect(localStorage.getItem('krushisetu-language')).toBe('mr'));
  view.unmount(); render(<LanguageProvider><App /></LanguageProvider>);
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('शेताशी जवळीक.');
});
