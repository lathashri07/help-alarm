import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AuthLayout from '../../components/AuthLayout.jsx';
import Button from '../../components/Button.jsx';
import Field from '../../components/Field.jsx';
import Notice from '../../components/Notice.jsx';
import PageHeading from '../../components/PageHeading.jsx';
import TextLink from '../../components/TextLink.jsx';
import * as authApi from './authApi.js';
import { fieldError, useSubmit } from './form-utils.js';
import { useFlow } from './flow-context.js';

const ASIDE = {
  headline: 'Locked out? We will get you back in.',
  text: 'A text code proves it is you. Your contacts and history stay exactly as they were.',
  note: 'Codes expire in 5 minutes.',
};

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const { setFlow } = useFlow();
  const [phone, setPhone] = useState('');

  const { busy, error, details, submit } = useSubmit(async () => {
    await authApi.sendCode(phone, 'PASSWORD_RESET');
    setFlow({ mode: 'reset', phone });
    navigate('/verify');
  });

  return (
    <AuthLayout title="Reset password" back="/login" aside={ASIDE}>
      <form onSubmit={submit} noValidate className="flex flex-col gap-5">
        <PageHeading title="Forgot your password?">
          Enter your phone number. We will text you a 6-digit code to confirm it is you.
        </PageHeading>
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
        <Button type="submit" loading={busy}>
          Send code
        </Button>
        <div className="rounded-card border border-line bg-surface p-4">
          <p className="text-[13px] leading-snug text-ink-muted">
            Codes expire in 5 minutes. After 5 wrong tries you will need to ask for a new code.
          </p>
        </div>
      </form>
      <div className="mt-auto md:mt-0">
        <TextLink to="/login">Back to log in</TextLink>
      </div>
    </AuthLayout>
  );
}
