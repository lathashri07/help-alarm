import { startTransition, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import AuthLayout from '../../components/AuthLayout.jsx';
import Button from '../../components/Button.jsx';
import Field from '../../components/Field.jsx';
import Notice from '../../components/Notice.jsx';
import PageHeading from '../../components/PageHeading.jsx';
import TextLink from '../../components/TextLink.jsx';
import * as authApi from './authApi.js';
import { useAuth } from './auth-context.js';
import { fieldError, useSubmit } from './form-utils.js';

const ASIDE = {
  headline: 'Help is one word away.',
  text: 'Say “help” twice, press SOS, or start a Safe-Walk. Your circle hears about it within seconds.',
  bullets: [
    'Voice and SOS triggers',
    'Safe-Walk check-in timer',
    'Escalation until someone replies',
  ],
};

export default function LoginPage() {
  const { startSession } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');

  const { busy, error, details, submit } = useSubmit(async () => {
    const data = await authApi.login(phone, password);
    startTransition(() => {
      startSession(data);
      navigate(location.state?.from?.pathname ?? '/', { replace: true });
    });
  });

  return (
    <AuthLayout aside={ASIDE}>
      <form onSubmit={submit} noValidate className="flex flex-col gap-5">
        <PageHeading title="Welcome back">Log in with your phone number and password.</PageHeading>
        {location.state?.notice && <Notice tone="success">{location.state.notice}</Notice>}
        {error && <Notice tone="danger">{error}</Notice>}
        <Field
          label="Phone number"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="+91 98765 43210"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          error={fieldError(details, 'phone')}
        />
        <Field
          label="Password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={fieldError(details, 'password')}
        />
        <TextLink to="/forgot-password" align="right">
          Forgot password?
        </TextLink>
        <Button type="submit" loading={busy}>
          Log in
        </Button>
      </form>
      <p className="mt-auto text-center text-[15px] text-ink-muted md:mt-0">
        New here?{' '}
        <TextLink to="/signup" inline>
          Create an account
        </TextLink>
      </p>
    </AuthLayout>
  );
}
