import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from './App.jsx';
import { AuthProvider } from './features/auth/AuthProvider.jsx';
import { routes } from './routes.js';

const mocks = vi.hoisted(() => ({ refreshAccessToken: vi.fn() }));
vi.mock('./lib/api.js', async (importOriginal) => ({
  ...(await importOriginal()),
  refreshAccessToken: mocks.refreshAccessToken,
}));

const renderAt = (path) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>,
  );

beforeEach(() => {
  mocks.refreshAccessToken.mockReset();
});

test('every design board has a unique route', () => {
  const ids = routes.map((r) => r.id);
  expect(new Set(ids).size).toBe(ids.length);
});

test('a visitor with no session is sent to the login screen', async () => {
  mocks.refreshAccessToken.mockRejectedValue(new Error('no session'));
  renderAt('/history');
  expect(await screen.findByText('Log in')).toBeTruthy();
});

test('a logged-in user skips the login screen', async () => {
  mocks.refreshAccessToken.mockResolvedValue({
    user: { id: 'u1', name: 'Priya' },
    accessToken: 't',
  });
  renderAt('/login');
  expect(await screen.findByText('Dashboard')).toBeTruthy();
});

test('contact pages need no login', async () => {
  mocks.refreshAccessToken.mockRejectedValue(new Error('no session'));
  renderAt('/t/abc123');
  expect(await screen.findByText('Live tracking')).toBeTruthy();
});
