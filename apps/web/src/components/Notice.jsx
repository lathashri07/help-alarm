const tones = {
  warning: 'border-[rgba(245,158,11,.45)] bg-[rgba(245,158,11,.14)] text-waiting-soft',
  danger: 'border-[rgba(239,68,68,.45)] bg-[rgba(239,68,68,.14)] text-danger-soft',
  success: 'border-[rgba(34,197,94,.45)] bg-[rgba(34,197,94,.14)] text-success-soft',
};

export default function Notice({ tone = 'warning', children }) {
  return (
    <div
      role={tone === 'danger' ? 'alert' : 'status'}
      className={`rounded-input border px-3.5 py-3 text-sm font-semibold leading-snug ${tones[tone]}`}
    >
      {children}
    </div>
  );
}
