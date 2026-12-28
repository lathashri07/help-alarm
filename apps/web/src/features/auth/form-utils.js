import { useState } from 'react';
import { toApiError } from '../../lib/api.js';

export const fieldError = (details, key) => details?.[key]?.[0];

/** Thrown by a form's own checks, in the same shape the server uses for field errors. */
export class FormError extends Error {
  constructor(details) {
    super('Invalid form');
    this.details = details;
  }
}

/**
 * Runs a form action and tracks busy / error state.
 * `fieldErrors` maps a server error code to the field that should show it,
 * for example { PHONE_TAKEN: 'phone' }.
 */
export function useSubmit(action, { fieldErrors = {} } = {}) {
  const [state, setState] = useState({ busy: false, error: null, errorCode: null, details: {} });

  async function submit(event) {
    event?.preventDefault();
    setState({ busy: true, error: null, errorCode: null, details: {} });
    try {
      await action();
      setState((s) => ({ ...s, busy: false }));
    } catch (err) {
      if (err instanceof FormError) {
        return setState({ busy: false, error: null, errorCode: null, details: err.details });
      }
      const apiError = toApiError(err);
      if (apiError.code === 'VALIDATION') {
        return setState({
          busy: false,
          error: null,
          errorCode: apiError.code,
          details: apiError.details,
        });
      }
      let message = apiError.message;
      const left = apiError.details.attemptsLeft;
      if (apiError.code === 'OTP_INVALID' && typeof left === 'number') {
        message += ` ${left} ${left === 1 ? 'try' : 'tries'} left.`;
      }
      const field = fieldErrors[apiError.code];
      if (field) {
        return setState({
          busy: false,
          error: null,
          errorCode: apiError.code,
          details: { [field]: [message] },
        });
      }
      setState({ busy: false, error: message, errorCode: apiError.code, details: {} });
    }
  }

  return { ...state, submit };
}
