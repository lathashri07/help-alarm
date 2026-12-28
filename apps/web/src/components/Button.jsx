const variants = {
  primary: 'bg-primary hover:bg-primary-hover',
  secondary: 'bg-primary-hover',
  outline: 'border border-line bg-transparent',
  danger: 'bg-danger',
  success: 'bg-success',
};

export default function Button({
  variant = 'primary',
  loading = false,
  disabled = false,
  className = '',
  children,
  ...props
}) {
  return (
    <button
      type="button"
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`flex h-[54px] w-full items-center justify-center gap-2 rounded-btn px-4 text-base font-semibold text-ink transition active:brightness-90 disabled:opacity-50 ${variants[variant]} ${className}`}
      {...props}
    >
      {loading ? 'Please wait…' : children}
    </button>
  );
}
