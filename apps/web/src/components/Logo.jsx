export default function Logo() {
  return (
    <div className="flex items-center gap-2.5 text-xl font-extrabold">
      <span
        aria-hidden="true"
        className="h-[30px] w-[30px] flex-none rounded-full bg-danger shadow-[0_0_0_5px_rgba(239,68,68,.25)]"
      />
      Help Alarm
    </div>
  );
}
