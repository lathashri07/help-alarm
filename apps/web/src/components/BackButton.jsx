import { Link } from 'react-router-dom';

export default function BackButton({ to }) {
  return (
    <Link
      to={to}
      aria-label="Back"
      className="flex h-11 w-11 flex-none items-center justify-center rounded-input border border-line bg-surface text-ink"
    >
      <span
        aria-hidden="true"
        className="ml-1 h-2.5 w-2.5 rotate-45 border-b-[2.5px] border-l-[2.5px] border-current"
      />
    </Link>
  );
}
