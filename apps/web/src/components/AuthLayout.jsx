import BackButton from './BackButton.jsx';
import Logo from './Logo.jsx';

export default function AuthLayout({ title, back, aside, children }) {
  return (
    <div className="flex min-h-full flex-col md:flex-row">
      <aside className="hidden w-[520px] flex-none flex-col justify-between border-r border-line bg-surface p-14 md:flex">
        <Logo />
        <div>
          <h2 className="text-[40px] font-bold leading-[1.1]">{aside.headline}</h2>
          <p className="mt-3.5 text-[17px] leading-normal text-ink-muted">{aside.text}</p>
        </div>
        {aside.bullets ? (
          <ul className="flex flex-col gap-2.5">
            {aside.bullets.map((b) => (
              <li key={b} className="flex items-start gap-3 text-[15px] text-ink-muted">
                <span
                  aria-hidden="true"
                  className="mt-[5px] h-3 w-3 flex-none rounded-full bg-accent"
                />
                {b}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-[13px] text-ink-muted">{aside.note}</p>
        )}
      </aside>

      <div className="flex flex-1 flex-col md:items-center md:justify-center">
        {title ? (
          <header className="flex min-h-[68px] items-center gap-3 px-5 pb-2 pt-5 md:hidden">
            {back && <BackButton to={back} />}
            <p className="text-[22px] font-bold">{title}</p>
          </header>
        ) : (
          <div className="px-5 pt-14 md:hidden">
            <Logo />
          </div>
        )}
        <main className="flex w-full flex-1 flex-col gap-4 px-5 pb-6 pt-3 md:max-w-[400px] md:flex-none md:p-0">
          {children}
        </main>
      </div>
    </div>
  );
}
