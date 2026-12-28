import { Link } from 'react-router-dom';

export default function TextLink({
  to,
  inline = false,
  align = 'center',
  className = '',
  ...props
}) {
  const layout = inline
    ? 'inline'
    : `flex min-h-touch items-center ${align === 'right' ? 'justify-end' : 'justify-center'}`;
  return (
    <Link
      to={to}
      className={`text-[15px] font-semibold text-accent ${layout} ${className}`}
      {...props}
    />
  );
}
