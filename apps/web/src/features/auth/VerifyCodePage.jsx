import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import AuthLayout from '../../components/AuthLayout.jsx';
import Button from '../../components/Button.jsx';
import Notice from '../../components/Notice.jsx';
import OtpInput from '../../components/OtpInput.jsx';
import PageHeading from '../../components/PageHeading.jsx';
import StepRow from '../../components/StepRow.jsx';
import TextLink from '../../components/TextLink.jsx';
import * as authApi from './authApi.js';
import { fieldError, useSubmit } from './form-utils.js';
import { useFlow } from './flow-context.js';

const MODES = {
  signup: {
    purpose: 'SIGNUP',
    back: '/signup',
    aside: {
      headline: 'Check your messages.',
      text: 'Enter the code we just sent. It works once.',
      note: 'Step 2 of 3',
    },
  },
  reset: {
    purpose: 'PASSWORD_RESET',
    back: '/forgot-password',
    aside: {
      headline: 'Check your messages.',
      text: 'Enter the code we just sent. It works once.',
      note: 'Codes expire in 5 minutes.',
    },
  },
};

const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

export default function VerifyCodePage() {
  const navigate = useNavigate();
  const { flow, updateFlow } = useFlow();
  const [code, setCode] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(60);
  const mode = MODES[flow?.mode];

  useEffect(() => {
    if (secondsLeft <= 0) return undefined;
    const timer = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [secondsLeft]);

  const verify = useSubmit(
    async () => {
      const data = await authApi.verifyOtp(flow.phone, mode.purpose, code);
      updateFlow({ token: data.signupToken ?? data.resetToken });
      navigate('/create-password');
    },
    { fieldErrors: { OTP_INVALID: 'code', OTP_LOCKED: 'code' } },
  );

  const resend = useSubmit(async () => {
    await authApi.requestOtp(flow.phone, mode.purpose);
    setCode('');
    setSecondsLeft(60);
  });

  if (!mode) return <Navigate to="/login" replace />; // opened directly, nothing to verify

  return (
    <AuthLayout title="Verify phone" back={mode.back} aside={mode.aside}>
      <form onSubmit={verify.submit} noValidate className="flex flex-col gap-5">
        {flow.mode === 'signup' && <StepRow step={2} />}
        <PageHeading title="Enter the code">
          We sent a 6-digit code to <b className="text-ink">{flow.phone}</b>.
        </PageHeading>
        <div>
          <OtpInput value={code} onChange={setCode} error={fieldError(verify.details, 'code')} />
          {fieldError(verify.details, 'code') && (
            <p role="alert" className="mt-2 text-[13px] text-danger-soft">
              {fieldError(verify.details, 'code')}
            </p>
          )}
        </div>
        {verify.error && <Notice tone="danger">{verify.error}</Notice>}
        {resend.error && <Notice tone="danger">{resend.error}</Notice>}
        {secondsLeft > 0 ? (
          <p className="text-[13px] text-ink-muted">Resend code in {clock(secondsLeft)}</p>
        ) : (
          <button
            type="button"
            onClick={resend.submit}
            disabled={resend.busy}
            className="min-h-touch self-start text-[15px] font-semibold text-accent disabled:opacity-50"
          >
            Resend code
          </button>
        )}
        <Button type="submit" loading={verify.busy} disabled={code.length < 6}>
          Verify
        </Button>
      </form>
      <TextLink to={mode.back}>Change number</TextLink>
    </AuthLayout>
  );
}
