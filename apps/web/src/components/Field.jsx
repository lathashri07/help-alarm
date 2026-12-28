import { useId } from 'react';

/** Label + input + error text, as in the component sheet. */
export default function Field({ label, error, className = '', ...props }) {
  const id = useId();
  const errorId = `${id}-error`;
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-[13px] font-semibold text-ink-muted">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className={`h-[52px] w-full rounded-input border bg-surface px-[14px] text-base text-ink focus:outline-none focus:ring-[3px] focus:ring-accent/30 disabled:opacity-50 ${
          error ? 'border-danger' : 'border-line focus:border-accent'
        }`}
        {...props}
      />
      {error && (
        <p id={errorId} role="alert" className="mt-1.5 text-[13px] text-danger-soft">
          {error}
        </p>
      )}
    </div>
  );
}
