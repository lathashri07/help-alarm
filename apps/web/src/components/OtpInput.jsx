import { useRef } from 'react';

const LENGTH = 6;

export default function OtpInput({ value, onChange, error, disabled }) {
  const refs = useRef([]);
  const focus = (i) => refs.current[Math.min(Math.max(i, 0), LENGTH - 1)]?.focus();

  function handleChange(i, raw) {
    const digits = raw.replace(/\D/g, '');
    if (!digits) {
      onChange(value.slice(0, i) + value.slice(i + 1)); // box cleared
      return;
    }
    // One digit typed, or several pasted / auto-filled by the phone from the SMS.
    const next = (value.slice(0, i) + digits + value.slice(i + digits.length)).slice(0, LENGTH);
    onChange(next);
    focus(i + digits.length);
  }

  function handleKeyDown(i, event) {
    if (event.key === 'Backspace' && !value[i] && i > 0) {
      event.preventDefault();
      onChange(value.slice(0, i - 1) + value.slice(i));
      focus(i - 1);
    }
  }

  return (
    <div className="flex gap-2.5">
      {Array.from({ length: LENGTH }, (_, i) => (
        <input
          key={i}
          ref={(el) => (refs.current[i] = el)}
          aria-label={`Digit ${i + 1}`}
          aria-invalid={error ? true : undefined}
          inputMode="numeric"
          autoComplete={i === 0 ? 'one-time-code' : 'off'}
          disabled={disabled}
          value={value[i] ?? ''}
          onChange={(e) => handleChange(i, e.target.value)}
          onKeyDown={(e) => handleKeyDown(i, e)}
          onFocus={(e) => e.target.select()}
          className={`h-[60px] min-w-0 flex-1 rounded-input border bg-surface p-0 text-center text-2xl font-bold text-ink focus:border-accent focus:outline-none focus:ring-[3px] focus:ring-accent/30 disabled:opacity-50 ${
            error ? 'border-danger' : 'border-line'
          }`}
        />
      ))}
    </div>
  );
}
