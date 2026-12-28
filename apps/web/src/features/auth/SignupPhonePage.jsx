import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AuthLayout from '../../components/AuthLayout.jsx';
import Button from '../../components/Button.jsx';
import Checkbox from '../../components/Checkbox.jsx';
import Field from '../../components/Field.jsx';
import Notice from '../../components/Notice.jsx';
import PageHeading from '../../components/PageHeading.jsx';
import StepRow from '../../components/StepRow.jsx';
import TextLink from '../../components/TextLink.jsx';
import * as authApi from './authApi.js';
import { FormError, fieldError, useSubmit } from './form-utils.js';
import { useFlow } from './flow-context.js';

const ASIDE = {
  headline: 'Set up your circle in three steps.',
  text: 'Verify your phone, set a password, then add the people who should hear from you.',
  note: 'Step 1 of 3',
};

const legalLink = 'font-semibold text-accent';

export default function SignupPhonePage() {
  const navigate = useNavigate();
  const { setFlow } = useFlow();
  const [phone, setPhone] = useState('');
  const [accepted, setAccepted] = useState(false);

  const { busy, error, details, submit } = useSubmit(
    async () => {
      if (!accepted) {
        throw new FormError({ privacy: ['Accept the Privacy Notice and Terms to continue.'] });
      }
      await authApi.sendCode(phone, 'SIGNUP');
      setFlow({ mode: 'signup', phone });
      navigate('/verify');
    },
    { fieldErrors: { PHONE_TAKEN: 'phone' } },
  );

  return (
    <AuthLayout title="Create account" back="/login" aside={ASIDE}>
      <form onSubmit={submit} noValidate className="flex flex-col gap-5">
        <StepRow step={1} />
        <PageHeading title="Your phone number">
          We verify it first, so your contacts know alerts really come from you.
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
        <Checkbox checked={accepted} onChange={setAccepted} error={fieldError(details, 'privacy')}>
          I accept the{' '}
          <a href="/privacy" target="_blank" rel="noreferrer" className={legalLink}>
            Privacy Notice
          </a>{' '}
          and{' '}
          <a href="/terms" target="_blank" rel="noreferrer" className={legalLink}>
            Terms
          </a>
          .
        </Checkbox>
        <Button type="submit" loading={busy}>
          Send code
        </Button>
      </form>
      <p className="mt-auto text-center text-[15px] text-ink-muted md:mt-0">
        Already have an account?{' '}
        <TextLink to="/login" inline>
          Log in
        </TextLink>
      </p>
    </AuthLayout>
  );
}
