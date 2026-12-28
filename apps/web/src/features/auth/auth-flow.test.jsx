import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from '../../App.jsx';
import { AuthProvider } from './AuthProvider.jsx';

const mocks = vi.hoisted(() => ({
  refreshAccessToken: vi.fn(),
  authApi: {
    requestOtp: vi.fn(),
    sendCode: vi.fn(),
    verifyOtp: vi.fn(),
    register: vi.fn(),
    login: vi.fn(),
    resetPassword: vi.fn(),
    logout: vi.fn(),
  },
}));
vi.mock('../../lib/api.js', async (importOriginal) => ({
  ...(await importOriginal()),
  refreshAccessToken: mocks.refreshAccessToken,
}));
vi.mock('./authApi.js', () => mocks.authApi);

const session = { user: { id: 'u1', name: 'Priya', phone: '+919876543210' }, accessToken: 'tok' };
const apiError = (code, message, details) => ({
  response: { data: { error: { code, message, details } } },
});

const renderAt = async (path) => {
  const { container } = render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>,
  );
  await waitFor(() => {
    expect(screen.queryByRole('status', { name: 'Loading Help Alarm' })).toBeNull();
    expect(container.firstChild).not.toBeNull();
  });
};

const type = (label, value) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const click = (name) => fireEvent.click(screen.getByRole('button', { name }));

beforeEach(() => {
  Object.values(mocks.authApi).forEach((fn) => fn.mockReset());
  mocks.refreshAccessToken.mockReset().mockRejectedValue(new Error('no session'));
});

test('sign-up: phone, code, password, then the permissions screen', async () => {
  mocks.authApi.sendCode.mockResolvedValue();
  mocks.authApi.verifyOtp.mockResolvedValue({ signupToken: 'signup-tok' });
  mocks.authApi.register.mockResolvedValue(session);
  await renderAt('/signup');

  type('Phone number', '98765 43210');
  fireEvent.click(screen.getByRole('checkbox'));
  click('Send code');
  expect(await screen.findByRole('heading', { name: 'Enter the code' })).toBeTruthy();
  expect(mocks.authApi.sendCode).toHaveBeenCalledWith('98765 43210', 'SIGNUP');

  fireEvent.change(screen.getByLabelText('Digit 1'), { target: { value: '123456' } });
  click('Verify');
  expect(await screen.findByRole('heading', { name: 'Set your password' })).toBeTruthy();
  expect(mocks.authApi.verifyOtp).toHaveBeenCalledWith('98765 43210', 'SIGNUP', '123456');

  type('Your name', 'Priya');
  type('Password', 'Walk2Home!42');
  type('Confirm password', 'Walk2Home!42');
  click('Create account');

  expect(await screen.findByRole('heading', { name: 'Permissions' })).toBeTruthy();
  expect(mocks.authApi.register).toHaveBeenCalledWith({
    signupToken: 'signup-tok',
    name: 'Priya',
    password: 'Walk2Home!42',
    privacyVersion: '1',
  });
});

test('sign-up needs the privacy notice to be accepted', async () => {
  await renderAt('/signup');
  type('Phone number', '98765 43210');
  click('Send code');
  expect(await screen.findByText('Accept the Privacy Notice and Terms to continue.')).toBeTruthy();
  expect(mocks.authApi.sendCode).not.toHaveBeenCalled();
});

test('sign-up shows "already has an account" under the phone field', async () => {
  mocks.authApi.sendCode.mockRejectedValue(
    apiError('PHONE_TAKEN', 'This number already has an account. Log in instead.'),
  );
  await renderAt('/signup');
  type('Phone number', '98765 43210');
  fireEvent.click(screen.getByRole('checkbox'));
  click('Send code');
  expect(
    await screen.findByText('This number already has an account. Log in instead.'),
  ).toBeTruthy();
});

test('a wrong code shows how many tries are left', async () => {
  mocks.authApi.sendCode.mockResolvedValue();
  mocks.authApi.verifyOtp.mockRejectedValue(
    apiError('OTP_INVALID', 'That code is wrong or has expired. Ask for a new one.', {
      attemptsLeft: 4,
    }),
  );
  await renderAt('/forgot-password');
  type('Phone number', '98765 43210');
  click('Send code');
  await screen.findByRole('heading', { name: 'Enter the code' });
  fireEvent.change(screen.getByLabelText('Digit 1'), { target: { value: '000000' } });
  click('Verify');
  expect(await screen.findByText(/4 tries left/)).toBeTruthy();
});

test('login: a wrong password shows the server message and stays on the page', async () => {
  mocks.authApi.login.mockRejectedValue(
    apiError('INVALID_CREDENTIALS', 'Phone number or password is wrong.'),
  );
  await renderAt('/login');
  type('Phone number', '98765 43210');
  type('Password', 'nope');
  click('Log in');
  expect(await screen.findByText('Phone number or password is wrong.')).toBeTruthy();
});

test('login sends you on to the page you first asked for', async () => {
  mocks.authApi.login.mockResolvedValue(session);
  await renderAt('/history');
  type('Phone number', '98765 43210');
  type('Password', 'correct horse');
  click('Log in');
  expect(await screen.findByRole('heading', { name: 'History' })).toBeTruthy();
});

test('forgot password: new password, then back to login with a notice', async () => {
  mocks.authApi.sendCode.mockResolvedValue();
  mocks.authApi.verifyOtp.mockResolvedValue({ resetToken: 'reset-tok' });
  mocks.authApi.resetPassword.mockResolvedValue();
  await renderAt('/forgot-password');

  type('Phone number', '98765 43210');
  click('Send code');
  await screen.findByRole('heading', { name: 'Enter the code' });
  expect(mocks.authApi.sendCode).toHaveBeenCalledWith('98765 43210', 'PASSWORD_RESET');

  fireEvent.change(screen.getByLabelText('Digit 1'), { target: { value: '123456' } });
  click('Verify');
  await screen.findByRole('heading', { name: 'Set a new password' });
  expect(screen.queryByLabelText('Your name')).toBeNull(); // no name field when resetting

  type('Password', 'Brand!new99');
  type('Confirm password', 'Brand!new99');
  click('Save password');

  expect(await screen.findByText('Password changed. Log in with your new password.')).toBeTruthy();
  expect(mocks.authApi.resetPassword).toHaveBeenCalledWith('reset-tok', 'Brand!new99');
});

test('the password screen catches a mismatch before calling the server', async () => {
  mocks.authApi.sendCode.mockResolvedValue();
  mocks.authApi.verifyOtp.mockResolvedValue({ signupToken: 't' });
  await renderAt('/signup');
  type('Phone number', '98765 43210');
  fireEvent.click(screen.getByRole('checkbox'));
  click('Send code');
  await screen.findByRole('heading', { name: 'Enter the code' });
  fireEvent.change(screen.getByLabelText('Digit 1'), { target: { value: '123456' } });
  click('Verify');
  await screen.findByRole('heading', { name: 'Set your password' });

  type('Your name', 'Priya');
  type('Password', 'Walk2Home!42');
  type('Confirm password', 'Different!42');
  click('Create account');
  expect(await screen.findByText('Passwords do not match.')).toBeTruthy();
  await waitFor(() => expect(mocks.authApi.register).not.toHaveBeenCalled());
});

test('opening the code screen directly sends you to login', async () => {
  await renderAt('/verify');
  expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeTruthy();
});
