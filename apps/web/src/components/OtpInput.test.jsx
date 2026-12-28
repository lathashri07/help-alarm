import { fireEvent, render, screen } from '@testing-library/react';
import OtpInput from './OtpInput.jsx';

test('a pasted or auto-filled code fills every box', () => {
  const onChange = vi.fn();
  render(<OtpInput value="" onChange={onChange} />);
  fireEvent.change(screen.getByLabelText('Digit 1'), { target: { value: '481 902' } });
  expect(onChange).toHaveBeenCalledWith('481902');
});

test('typing one digit adds it after the existing ones', () => {
  const onChange = vi.fn();
  render(<OtpInput value="48" onChange={onChange} />);
  fireEvent.change(screen.getByLabelText('Digit 3'), { target: { value: '1' } });
  expect(onChange).toHaveBeenCalledWith('481');
});

test('letters are ignored', () => {
  const onChange = vi.fn();
  render(<OtpInput value="" onChange={onChange} />);
  fireEvent.change(screen.getByLabelText('Digit 1'), { target: { value: 'a' } });
  expect(onChange).toHaveBeenCalledWith('');
});
