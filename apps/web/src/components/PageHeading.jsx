export default function PageHeading({ title, children }) {
  return (
    <div>
      <h1 className="text-[28px] font-bold leading-[1.15]">{title}</h1>
      {children && <p className="mt-2 text-[15px] leading-normal text-ink-muted">{children}</p>}
    </div>
  );
}
