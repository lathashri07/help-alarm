const tones = {
  neutral: 'border-line bg-surface text-ink-muted',
  ok: 'border-[rgba(34,197,94,.45)] bg-[rgba(34,197,94,.14)] text-success-soft',
  waiting: 'border-[rgba(245,158,11,.45)] bg-[rgba(245,158,11,.14)] text-waiting-soft',
  danger: 'border-[rgba(239,68,68,.45)] bg-[rgba(239,68,68,.14)] text-danger-soft',
  selected: 'border-primary bg-primary text-ink',
};

/** Status label. Colour is never the only signal: every chip also has words. */
export default function Chip({ tone = 'neutral', dot = true, children }) {
  return (
    <span
      className={`inline-flex h-7 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 text-xs font-semibold ${tones[tone]} ${
        dot
          ? "before:h-1.5 before:w-1.5 before:rounded-full before:bg-current before:content-['']"
          : ''
      }`}
    >
      {children}
    </span>
  );
}
