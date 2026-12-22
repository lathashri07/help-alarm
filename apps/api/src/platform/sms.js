import { config } from './config.js';
import { logger } from './logger.js';

/**
 * SmsProvider contract: send({ to, body, idempotencyKey }) -> { providerMessageId }
 * The same idempotencyKey must never send twice (Phase 3: no double sends on job replay).
 */
export class FakeSmsProvider {
  sent = [];

  async send({ to, body, idempotencyKey }) {
    const existing = idempotencyKey && this.sent.find((m) => m.idempotencyKey === idempotencyKey);
    if (existing) return { providerMessageId: existing.providerMessageId };

    const providerMessageId = `fake-${this.sent.length + 1}`;
    this.sent.push({ to, body, idempotencyKey, providerMessageId });
    logger.info({ to, body }, 'FAKE SMS (not really sent)');
    if (config.NODE_ENV === 'development') {
      console.info(
        `\n\x1b[43m\x1b[30m FAKE SMS \x1b[0m \x1b[33m-> ${to}:\x1b[0m \x1b[1m${body}\x1b[0m\n`,
      );
    }
    return { providerMessageId };
  }

  /** Test and dev helper: the last message sent to a number. */
  lastTo(to) {
    return [...this.sent].reverse().find((m) => m.to === to);
  }
}

let provider;

export function getSmsProvider() {
  if (provider) return provider;
  if (config.SMS_PROVIDER === 'twilio') {
    throw new Error('The Twilio adapter is added in step 6.4.');
  }
  if (config.NODE_ENV === 'production') {
    throw new Error('SMS_PROVIDER=fake is not allowed in production.');
  }
  provider = new FakeSmsProvider();
  return provider;
}
