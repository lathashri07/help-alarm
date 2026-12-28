export default function Checkbox({ checked, onChange, error, children }) {
  return (
    <div>
      <label className="flex min-h-touch items-start gap-3 text-[13px] leading-snug text-ink">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          aria-invalid={error ? true : undefined}
          className="mt-0.5 h-5 w-5 flex-none accent-primary"
        />
        <span>{children}</span>
      </label>
      {error && (
        <p role="alert" className="mt-1 text-[13px] text-danger-soft">
          {error}
        </p>
      )}
    </div>
  );
}
