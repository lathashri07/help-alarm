/** Board 1.1. Shown while the session is being restored. */
export default function Splash() {
  return (
    <div
      role="status"
      aria-label="Loading Help Alarm"
      className="flex h-full flex-col items-center justify-center gap-7"
      style={{
        background:
          'radial-gradient(ellipse at 50% 28%, rgba(122,46,192,.38), transparent 62%), #0B0B0D',
      }}
    >
      <span className="flex h-28 w-28 items-center justify-center rounded-full border-[3px] border-primary">
        <span className="h-12 w-12 rounded-full bg-danger" />
      </span>
      <div className="text-center">
        <p className="text-[34px] font-extrabold leading-tight">Help Alarm</p>
        <p className="mt-2 text-[15px] text-ink-muted">Help is one word away.</p>
      </div>
    </div>
  );
}
