/** Row of bars: step progress (3 bars) and password strength (4 bars). */
export default function Meter({ level, total, label, className = '' }) {
  return (
    <div
      role="img"
      aria-label={label ?? `${level} of ${total}`}
      className={`flex gap-1.5 ${className}`}
    >
      {Array.from({ length: total }, (_, i) => (
        <i
          key={i}
          className={`block h-1.5 flex-1 rounded-[3px] ${i < level ? 'bg-success' : 'bg-line'}`}
        />
      ))}
    </div>
  );
}
