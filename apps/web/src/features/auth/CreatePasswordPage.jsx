import { startTransition, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import AuthLayout from '../../components/AuthLayout.jsx';
import Button from '../../components/Button.jsx';
import Chip from '../../components/Chip.jsx';
import Field from '../../components/Field.jsx';
import Meter from '../../components/Meter.jsx';
import Notice from '../../components/Notice.jsx';
import PageHeading from '../../components/PageHeading.jsx';
import StepRow from '../../components/StepRow.jsx';
import TextLink from '../../components/TextLink.jsx';
import * as authApi from './authApi.js';
import { useAuth } from './auth-context.js';
import { PRIVACY_VERSION } from './constants.js';
import { FormError, fieldError, useSubmit } from './form-utils.js';
import { useFlow } from './flow-context.js';
import { passwordStrength } from './password-strength.js';

const ASIDES = {
  signup: {
    headline: 'Almost there.',
    text: 'Choose a password only you know. You will confirm it before ending any alert.',
    note: 'Step 3 of 3',
  },
  reset: {
    headline: 'Locked out? We will get you back in.',
    text: 'A text code proves it is you. Your contacts and history stay exactly as they were.',
    note: 'Codes expire in 5 minutes.',
  },
};

export default function CreatePasswordPage() {
  const navigate = useNavigate();
  const { startSession } = useAuth();
  const { flow, clearFlow } = useFlow();
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const isReset = flow?.mode === 'reset';
  const strength = passwordStrength(password);

  const { busy, error, errorCode, details, submit } = useSubmit(async () => {
    const problems = {};
    if (!isReset && !name.trim()) problems.name = ['Enter your name.'];
    if (password.length < 8) problems.password = ['Use at least 8 characters.'];
    if (confirm !== password) problems.confirm = ['Passwords do not match.'];
    if (Object.keys(problems).length > 0) throw new FormError(problems);

    if (isReset) {
      await authApi.resetPassword(flow.token, password);
      startTransition(() => {
        clearFlow();
        navigate('/login', {
          replace: true,
          state: { notice: 'Password changed. Log in with your new password.' },
        });
      });
    } else {
      const data = await authApi.register({
        signupToken: flow.token,
        name,
        password,
        privacyVersion: PRIVACY_VERSION,
      });
      startTransition(() => {
        clearFlow();
        startSession(data);
        navigate('/permissions', { replace: true });
      });
    }
  });

  if (!flow?.token) return <Navigate to="/login" replace />; // opened directly, nothing verified

  const startOver = isReset ? '/forgot-password' : '/signup';

  return (
    <AuthLayout
      title={isReset ? 'New password' : 'Create account'}
      back={startOver}
      aside={ASIDES[flow.mode]}
    >
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        {isReset ? (
          <div>
            <Chip tone="ok">Phone verified</Chip>
          </div>
        ) : (
          <StepRow step={3} done="Phone verified" />
        )}
        <PageHeading title={isReset ? 'Set a new password' : 'Set your password'}>
          {isReset
            ? 'Choose a password only you know. You will log in with it next.'
            : 'You will use your phone number and this password to log in.'}
        </PageHeading>
        {error && <Notice tone="danger">{error}</Notice>}
        {(errorCode === 'SIGNUP_TOKEN_INVALID' || errorCode === 'RESET_TOKEN_INVALID') && (
          <TextLink to={startOver}>Start again</TextLink>
        )}
        {!isReset && (
          <Field
            label="Your name"
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            error={fieldError(details, 'name')}
          />
        )}
        <Field
          label="Password"
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={fieldError(details, 'password') ?? fieldError(details, 'newPassword')}
        />
        <Meter
          level={strength.level}
          total={4}
          label={`Password strength ${strength.level} of 4`}
        />
        <p className="text-[13px] leading-snug text-ink-muted">{strength.label}</p>
        <Field
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          error={fieldError(details, 'confirm')}
        />
        <Button type="submit" loading={busy} className="mt-auto md:mt-2">
          {isReset ? 'Save password' : 'Create account'}
        </Button>
      </form>
    </AuthLayout>
  );
}
